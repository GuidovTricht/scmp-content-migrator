import type { ClientSDK, QueryMap, MutationMap } from "@sitecore-marketplace-sdk/client"
import type {
    ContentTransferRequest,
    ContentTransferResult,
    ContentTransferStatusResult,
    BlobStatusResult,
    GetChunkResult,
    DataTrees,
} from "../types/contentTransfer"
import { parseContentDisposition, getBooleanValue, getNumberValue } from "../utils/responseUtils"

/**
 * Logs an error with context and rethrows it.
 * @param context - Description of where the error occurred
 * @param error - The error object
 */
function logAndThrow(context: string, error: unknown): never {
    console.error(context, error);
    throw error;
}

/**
 * Creates a new content transfer
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param dataTrees The data trees for the transfer
 * @returns The created ContentTransferResult
 */
export const createContentTransfer = async (client: ClientSDK, request: ContentTransferRequest, dataTrees: DataTrees): Promise<ContentTransferResult> => {
    try {
        const result = await executeMutationCall(client, "xmc.contentTransfer.createContentTransfer", {
            body: {
                configuration: { dataTrees },
                transferId: request.transferId as string,
            },
            query: {
                sitecoreContextId: request.source?.environmentId
            },
        });
        if (!result || typeof result !== 'object' || !('response' in result)) {
            throw new Error('Invalid response from createContentTransfer');
        }
        return { id: request.transferId } as ContentTransferResult;
    } catch (error) {
        logAndThrow("Failed to create content transfer:", error);
    }
}

/**
 * Gets a content transfer status by ID
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param transferId The transfer ID
 * @returns The ContentTransferStatusResult
 */
export const getContentTransfer = async (client: ClientSDK, request: ContentTransferRequest, transferId: string): Promise<ContentTransferStatusResult> => {
    try {
        const result = await executeQueryCall(client, "xmc.contentTransfer.getContentTransferStatus", {
            path: { transferId },
            query: {
                sitecoreContextId: request.source?.environmentId
            },
        });
        if (!result || typeof result !== 'object') {
            throw new Error('Invalid response from getContentTransfer');
        }
        return result.data as unknown as ContentTransferStatusResult;
    } catch (error) {
        logAndThrow("Failed to get content transfer:", error);
    }
}

/**
 * Deletes a content transfer for source and target
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param transferId The transfer ID
 */
export const deleteContentTransfer = async (client: ClientSDK, request: ContentTransferRequest, transferId: string): Promise<void> => {
    try {
        const deletePromises = [
            executeMutationCall(client, "xmc.contentTransfer.deleteContentTransfer", {
                path: { transferId },
                query: { sitecoreContextId: request.source?.environmentId }
            }),
            executeMutationCall(client, "xmc.contentTransfer.deleteContentTransfer", {
                path: { transferId },
                query: { sitecoreContextId: request.target?.environmentId }
            })
        ];

        Promise.all(deletePromises);
    } catch (error) {
        logAndThrow("Failed to delete content transfer:", error);
    }
}

/**
 * Gets a chunk of a chunk set
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param transferId The transfer ID
 * @param chunkSetId The chunk set ID
 * @param chunkIndex The chunk index
 * @returns The chunk result
 */
export const getChunk = async (client: ClientSDK, request: ContentTransferRequest, transferId: string, chunkSetId: string, chunkIndex: number): Promise<GetChunkResult> => {
    try {
        const result = await executeQueryCall(client, "xmc.contentTransfer.getChunk", {
            parseAs: 'blob',
            path: {
                transferId,
                chunksetId: chunkSetId,
                chunkId: chunkIndex
            },
            query: {
                sitecoreContextId: request.source?.environmentId
            },
        });
        
        if (!result || typeof result !== 'object' || !('response' in result) || !('data' in result)) {
            throw new Error('Invalid response from getChunk');
        }
        if (!result.response || !result.response.headers) {
            throw new Error('Response headers are missing in getChunk');
        }
        const parsedData = parseContentDisposition(result.response.headers.get('Content-Disposition') as string);
        let itemsProcessed = getNumberValue(parsedData, "ItemsProcessed", 0)
        let itemsSkipped = getNumberValue(parsedData, "ItemsSkipped", 0)
        if (itemsProcessed === 0 && itemsSkipped === 0) {
            throw new Error('ItemsProcessed and ItemsSkipped are empty');
        }
        const blob = result.data as Blob;
        if (!blob || blob.size === 0) {
            throw new Error('Content stream is empty');
        }
        return {
            Blob: blob,
            IsMedia: getBooleanValue(parsedData, "IsMedia", false),
            ItemsProcessed: itemsProcessed,
            ItemsSkipped: itemsSkipped
        };
    } catch (error) {
        logAndThrow("Failed to get chunk:", error);
    }
}

/**
 * Saves a chunk of a chunk set to target environment
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param transferId The transfer ID
 * @param getChunkBlob The chunk blob
 * @param chunkSetId The chunk set ID
 * @param chunkIndex The chunk index
 * @param isMedia Whether the chunk is media
 */
export const saveChunk = async (client: ClientSDK, request: ContentTransferRequest, transferId: string, getChunkBlob: Blob, chunkSetId: string, chunkIndex: number, isMedia: boolean): Promise<void> => {
    try {
        await executeMutationCall(client, "xmc.contentTransfer.saveChunk", {
            body: getChunkBlob,
            path: {
                transferId,
                chunksetId: chunkSetId,
                chunkId: chunkIndex
            },
            query: {
                isMedia,
                sitecoreContextId: request.target?.environmentId
            },
        });
    } catch (error) {
        logAndThrow("Failed to save chunk:", error);
    }
}

/**
 * Completes a chunk set transfer
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param transferId The transfer ID
 * @param chunkSetId The chunk set ID
 * @returns The file name
 */
export const completeChunkSet = async (client: ClientSDK, request: ContentTransferRequest, transferId: string, chunkSetId: string): Promise<string> => {
    try {
        const result = await executeMutationCall(client, "xmc.contentTransfer.completeChunkSetTransfer", {
            path: {
                transferId,
                chunksetId: chunkSetId
            },
            query: {
                sitecoreContextId: request.target?.environmentId
            },
        });
        if (!result || typeof result !== 'object' || !('data' in result)) {
            throw new Error('Invalid response from completeChunkSet');
        }
        let fileName = result.data?.ContentTransferFileName as string;
        if (!fileName || fileName === "") {
            throw new Error('ContentTransferFileName was not returned in response');
        }
        return fileName;
    } catch (error) {
        logAndThrow("Failed to complete chunkset:", error);
    }
}

/**
* Gets blob state
* @param client The client SDK instance
* @param request The content transfer request
* @param fileName The file name
* @returns The blob status result
*/
export const getBlobState = async (client: ClientSDK, request: ContentTransferRequest, fileName: string): Promise<BlobStatusResult> => {
    try {
        const result = await executeQueryCall(client, "xmc.contentTransfer.getBlobState", {
            query: {
                fileName,
                sitecoreContextId: request.target?.environmentId
            },
        });
        if (!result || typeof result !== 'object' || !('data' in result)) {
            throw new Error('Invalid response from getBlobState');
        }
        const blobState = result.data as BlobStatusResult;
        if (!blobState) {
            throw new Error('Invalid blob state response');
        }
        return blobState;
    } catch (error) {
        logAndThrow("Failed to get blob state:", error);
    }
}

/**
 * Consumes file
 * @param client The client SDK instance
 * @param request The content transfer request
 * @param fileName The file name
 * @returns The result of the consume file operation
 */
export const consumeFile = async (client: ClientSDK, request: ContentTransferRequest, fileName: string) => {
    try {
        const result = await executeQueryCall(client, "xmc.contentTransfer.consumeFile", {
            query: {
                databaseName: "master",
                fileName: `blob://${fileName}`,
                sitecoreContextId: request.target?.environmentId
            },
        });
        if (!result) {
            throw new Error('Invalid consume file response');
        }
        return result;
    } catch (error) {
        logAndThrow("Failed to consume file:", error);
    }
}

/**
 * Executes a mutation call to the client SDK
 * @param client The client SDK instance
 * @param query The mutation
 * @param params The parameters for the call
 * @returns The result of the call
 */
export const executeMutationCall = async <E extends keyof MutationMap>(
    client: ClientSDK,
    query: E,
    params: MutationMap[E]['params']
): Promise<MutationMap[E]['response']> => {
    try {
        const response = await client.mutate(query, { params }) as { response: Response; data: unknown };
        if (!response.response.ok || (response.response.status != 200 && response.response.status != 201 && response.response.status != 202 && response.response.status != 204)) {
            throw new Error(`Request failed: ${response.response.statusText}`);
        }
        return response as MutationMap[E]['response'];
    } catch (error) {
        logAndThrow(`Failed to execute API call to ${query}:`, error);
    }
}

/**
 * Executes a query call to the client SDK
 * @param client The client SDK instance
 * @param query The Query
 * @param params The parameters for the call
 * @returns The result of the call
 */
export const executeQueryCall = async <E extends keyof QueryMap>(
    client: ClientSDK,
    query: E,
    params: QueryMap[E]['params']
): Promise<QueryMap[E]['response']> => {
    try {
        const response = await client.query(query, { params });
        if ('error' in response && response.error !== undefined) {
            throw new Error(`Request failed: ${String(response.error)}`);
        }
        if (!response.isSuccess) {
            throw new Error(`Request failed: ${String(response.error?.message)}`);
        }
        return response.data as QueryMap[E]['response'];
    } catch (error) {
        logAndThrow(`Failed to execute API call to ${query}:`, error);
    }
}