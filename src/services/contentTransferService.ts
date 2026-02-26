import type { ClientSDK } from "@sitecore-marketplace-sdk/client";
import {
  type ContentTransferRequest,
  type ContentTransferResult,
  type ContentTransferStatusResult,
  type DataTrees,
  type ConsumedFile,
  BlobState,
  type BlobResult,
  ContentTransferStatus,
} from "../types/contentTransfer";
import {
  createContentTransfer,
  deleteContentTransfer,
  getContentTransfer as getContentTransferStatus,
  getChunk,
  saveChunk,
  completeChunkSet,
  getBlobState,
  consumeFile,
} from "../services/sdkClientService";
import { v4 as uuidv4 } from "uuid";
import {
  isStatusComplete,
  sumChunkSetTotalItems,
  getCurrentIsoDate,
} from "../utils/contentTransferUtils";

/**
 * Creates a new content transfer and manages the full transfer lifecycle.
 * @param client The Sitecore Marketplace SDK client
 * @param request The content transfer request
 * @returns The final ContentTransferResult
 */
export const processContentTransfer = async (
  client: ClientSDK,
  request: ContentTransferRequest,
  setTransferResults: (results: ContentTransferResult) => void
): Promise<ContentTransferResult> => {
  try {
    // Create the content transfer
    request.transferId = uuidv4();
    const transferResult = await startContentTransfer(client, request);
    transferResult.Message = "Started content transfer";
    setTransferResults(transferResult);

    // Poll for completion
    const statusResult = await pollContentTransfer(
      client,
      request,
      transferResult,
      2000,
      30,
      setTransferResults
    );
    const consumedFiles = await processChunks(
      client,
      request,
      statusResult,
      transferResult,
      setTransferResults
    );
    const blobResults = await getConsumedTransferFilesState(
      client,
      request,
      consumedFiles
    );
    await getTransferStats(
      consumedFiles,
      blobResults,
      transferResult,
      setTransferResults
    );

    // Clean up the transfer
    await deleteContentTransfer(client, request, transferResult.id);

    transferResult.EndTime = getCurrentIsoDate();

    setTransferResults({
      ...transferResult,
      State: "Completed",
      Message: `Content Transfer completed with ${transferResult.ProcessedCount} items processed.`,
      PercentageComplete: 100,
    });

    return transferResult;
  } catch (error) {
    console.error("Failed to process content transfer:", error);
    throw error;
  }
};

/**
 * Starts a new content transfer
 * @param client The Sitecore Marketplace SDK client
 * @param request The content transfer request
 * @returns The initial ContentTransferResult
 */
export const startContentTransfer = async (
  client: ClientSDK,
  request: ContentTransferRequest
): Promise<ContentTransferResult> => {
  try {
    const dataTrees: DataTrees =
      request.source?.items?.map((item) => ({
        itemPath: item.itemPath as string,
        scope: item.includeChildren ? "ItemAndDescendants" : "SingleItem",
        mergeStrategy: request.options.conflictResolution,
      })) ?? [];

    const createContentTranferResult = await createContentTransfer(
      client,
      request,
      dataTrees
    );
    return {
      ...createContentTranferResult,
      StartTime: getCurrentIsoDate(),
      FailedCount: 0,
      SkippedCount: 0,
      ProcessedCount: 0,
    };
  } catch (error) {
    console.error("Failed to start content transfer:", error);
    throw error;
  }
};

/**
 * Polls a content transfer until it completes or fails
 * @param client The Sitecore Marketplace SDK client
 * @param request The content transfer request
 * @param contentTransferResult The transfer result object to update
 * @param interval Polling interval in ms
 * @param maxAttempts Maximum polling attempts
 * @returns The final ContentTransferStatusResult
 */
export const pollContentTransfer = async (
  client: ClientSDK,
  request: ContentTransferRequest,
  contentTransferResult: ContentTransferResult,
  interval = 2000,
  maxAttempts = 30,
  setTransferResults: (results: ContentTransferResult) => void
): Promise<ContentTransferStatusResult> => {
  for (let attempts = 0; attempts < maxAttempts; attempts++) {
    const transferResult = await getContentTransferStatus(
      client,
      request,
      contentTransferResult.id
    );
    contentTransferResult.TotalCount = sumChunkSetTotalItems(transferResult);
    //In progress state until chunks are processed
    contentTransferResult.State = transferResult.State;
    setTransferResults({
      ...contentTransferResult,
      State: "InProgress",
      Message: `Content Transfer is in progress with ${contentTransferResult.TotalCount} items processed.`,
      TotalCount: 0,
      PercentageComplete: Math.min(
        Math.floor((attempts / maxAttempts) * 100),
        30
      ),
    });

    console.log(`Completed percent ${attempts + 1}/${maxAttempts}: Current state is ${Math.min(
      Math.floor((attempts / maxAttempts) * 100),
      30
    )}`);


    if (["Completed", "Failed", "Cancelled"].includes(transferResult.State))
      return transferResult;

    await new Promise((resolve) => setTimeout(resolve, interval));
  }
  throw new Error(`Polling timed out after ${maxAttempts} attempts`);
};

/**
 * Processes all chunks for a transfer.
 * @param client The Sitecore Marketplace SDK client
 * @param request The content transfer request
 * @param statusResult The transfer status result
 * @param transferResult The transfer result object to update
 * @returns An array of ConsumedFile objects
 */
export const processChunks = async (
  client: ClientSDK,
  request: ContentTransferRequest,
  statusResult: ContentTransferStatusResult,
  transferResult: ContentTransferResult,
  setTransferResults: (results: ContentTransferResult) => void
): Promise<ConsumedFile[]> => {
  // Check if state is "Completed"
  if (statusResult.State !== "Completed") {
    console.log(`Current state is ${statusResult.State}, need it completed`);
    return [];
  }

  // Array to hold all processing results
  const results: ConsumedFile[] = [];

  // Process each chunk set
  for (const chunkSet of statusResult.ChunkSetsMetadata) {
    const { ChunkSetId, ChunkCount } = chunkSet;

    console.log(`Processing set ${ChunkSetId} with ${ChunkCount} chunk(s)`);
    let processed = 0;
    let skipped = 0;

    setTransferResults({
      ...transferResult,
      State: "InProgress",
      Message: `Processing set ${ChunkSetId} with ${ChunkCount} chunk(s)`,
      TotalCount: 0,
      PercentageComplete: 30,
    });

    try {
      // Process each chunk in the chunk set
      for (let chunkIndex = 0; chunkIndex < ChunkCount; chunkIndex++) {
        // get the chunk
        const getChunkResult = await getChunk(
          client,
          request,
          transferResult.id,
          chunkSet.ChunkSetId,
          chunkIndex
        );

        processed += getChunkResult.ItemsProcessed;
        console.log(
          `Retrieved chunk ${chunkIndex + 1}/${ChunkCount} from set ${ChunkSetId}`
        );

        setTransferResults({
          ...transferResult,
          State: "InProgress",
          Message: `Retrieved chunk ${chunkIndex + 1}/${ChunkCount} from set ${ChunkSetId}`,
          TotalCount: 0,
          PercentageComplete: 30 + Math.min(
            Math.floor((chunkIndex / ChunkCount) * 100),
            15
          ),
        });

        console.log(`Completed percent ${30 + Math.min(
          Math.floor((chunkIndex / ChunkCount) * 100),
          15
        )}`);

        // save the chunk
        await saveChunk(
          client,
          request,
          transferResult.id,
          getChunkResult.Blob,
          ChunkSetId,
          chunkIndex,
          getChunkResult.IsMedia
        );

        skipped += getChunkResult.ItemsSkipped;
        console.log(
          `Processed chunk ${chunkIndex + 1}/${ChunkCount} from set ${ChunkSetId}`
        );

        setTransferResults({
          ...transferResult,
          State: "InProgress",
          Message: `Processed chunk ${chunkIndex + 1}/${ChunkCount} from set ${ChunkSetId}`,
          TotalCount: 0,
          PercentageComplete: 45 + Math.min(
            Math.floor((chunkIndex / ChunkCount) * 100),
            15
          ),
        });
      }
      //complete chunk set here
      const fileName = await completeChunkSet(
        client,
        request,
        transferResult.id,
        ChunkSetId
      );

      //consume file
      await consumeFile(client, request, fileName);

      // Add the result to the array
      results.push({
        Filename: fileName,
        TotalItemsCount: chunkSet.TotalItemCount,
        ProcessedItemsCount: processed,
        SkippedItemsCount: skipped,
      });
    } catch (error) {
      console.error(`Error processing chunk from set ${ChunkSetId}:`, error);
      transferResult.FailedCount += chunkSet.TotalItemCount;
    }
  }

  console.log(
    `Completed processing all chunks. Total results: ${results.length}`
  );
  return results;
};

/**
 * Polls the state of consumed transfer files until all reach a terminal state.
 * @param client The Sitecore Marketplace SDK client
 * @param request The content transfer request
 * @param files The files to check
 * @param pollingInterval Polling interval in ms
 * @returns An array of BlobResult objects
 */
export const getConsumedTransferFilesState = async (
  client: ClientSDK,
  request: ContentTransferRequest,
  files: ConsumedFile[],
  pollingInterval = 1000
): Promise<BlobResult[]> => {
  type FileStatus = {
    Filename: string;
    State: BlobState | string;
    complete: boolean;
  };
  const fileStatuses: FileStatus[] = files.map((file) => ({
    Filename: file.Filename,
    State: BlobState.Unknown,
    complete: false,
  }));

  // Continue polling until all files reach terminal state
  while (!fileStatuses.every((f) => f.complete)) {
    await Promise.all(
      fileStatuses.map(async (fileStatus) => {
        if (fileStatus.complete) return;
        try {
          const blobStatusResult = await getBlobState(
            client,
            request,
            fileStatus.Filename
          );
          fileStatus.State = blobStatusResult.BlobState;
          if (isStatusComplete(blobStatusResult.BlobState)) {
            fileStatus.complete = true;
          }
        } catch (error) {
          fileStatus.State = BlobState.Error;
          fileStatus.complete = true;
        }
      })
    );
    if (fileStatuses.every((f) => f.complete)) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, pollingInterval));
  }
  // Return only the BlobResult shape
  return fileStatuses.map(({ Filename, State }) => ({
    Filename,
    State: State as BlobState,
  }));
};

/**
 * Updates transfer statistics based on consumed files and blob statuses.
 * @param files The consumed files
 * @param blobResults The blob results
 * @param transferResult The transfer result object to update
 */
export const getTransferStats = async (
  files: ConsumedFile[],
  blobResults: BlobResult[],
  transferResult: ContentTransferResult,
  setTransferResults: (results: ContentTransferResult) => void
): Promise<void> => {
  const stateMap = new Map(
    blobResults.map((blob) => [blob.Filename, blob.State])
  );

  files.forEach((file) => {
    const state = stateMap.get(file.Filename);
    if (isStatusComplete(state)) {
      transferResult.ProcessedCount += file.ProcessedItemsCount;
      transferResult.SkippedCount += file.SkippedItemsCount;
    } else {
      // For all other states (including undefined if no matching blob result)
      transferResult.FailedCount += file.TotalItemsCount;
    }

    setTransferResults({
      ...transferResult,
      State: "InProgress",
      Message: `Processing Contents ${file.ProcessedItemsCount}/${file.TotalItemsCount} from file ${file.Filename}`,
      TotalCount: file.ProcessedItemsCount,
      PercentageComplete: 60 + Math.min(
        Math.floor(
          (file.ProcessedItemsCount +
            transferResult.SkippedCount +
            transferResult.FailedCount / file.TotalItemsCount) *
            100
        ),
        30
      ),
    });
  });
};

/**
 * Evaluates the overall transfer state based on the ContentTransferResult.
 * @param transferResult The content transfer result
 * @returns The TransferState enum value
 */
export const evaluateTransferState = (
  transferResult: ContentTransferResult
): ContentTransferStatus => {
  const { State, ProcessedCount, SkippedCount, FailedCount } = transferResult;

  if (State === "Completed") {
    if (FailedCount === 0 && ProcessedCount + SkippedCount > 0)
      return "Completed";
    if (FailedCount > 0 && ProcessedCount + SkippedCount > 0)
      return "PartialSuccess";
  }
  if (
    State === "Failed" ||
    (transferResult.ProcessedCount + transferResult.SkippedCount === 0 &&
      transferResult.FailedCount > 0)
  ) {
    return "Failed";
  }

  return "InProgress";
};
