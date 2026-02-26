import {
  createContentTransfer,
  getContentTransfer,
  deleteContentTransfer,
  saveChunk,
  completeChunkSet,
  getBlobState,
  consumeFile,
  executeMutationCall,
  executeQueryCall,
} from '../../services/sdkClientService';
import { type ContentTransferRequest, type ContentTransferStatusResult, type BlobStatusResult, BlobState } from '../../types/contentTransfer';
import { Request as UndiciRequest, Response as UndiciResponse, Headers as UndiciHeaders, fetch as undiciFetch } from 'undici';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ClientSDK } from '@sitecore-marketplace-sdk/client';

// Mock the Request and Response objects to include the required properties
const Request = UndiciRequest as unknown as typeof globalThis.Request;
const Response = UndiciResponse as unknown as typeof globalThis.Response;
const Headers = UndiciHeaders as unknown as typeof globalThis.Headers;

if (!globalThis.fetch) globalThis.fetch = undiciFetch as unknown as typeof fetch;
if (!globalThis.Request) globalThis.Request = Request as unknown as typeof Request;
if (!globalThis.Response) globalThis.Response = Response as unknown as typeof Response;
if (!globalThis.Headers) globalThis.Headers = Headers as unknown as typeof Headers;

describe('SDK Client Service', () => {
  let originalConsoleError: typeof console.error;
  let originalConsoleLog: typeof console.log;
  let mockClient: Partial<ClientSDK>;
  let mockRequest: ContentTransferRequest;

  beforeEach(() => {
    originalConsoleError = console.error;
    originalConsoleLog = console.log;
    console.error = vi.fn();
    console.log = vi.fn();

    mockClient = {
      mutate: vi.fn(),
      query: vi.fn(),
    } as any;

    afterEach(() => {
      console.error = originalConsoleError;
      console.log = originalConsoleLog;
    });

    mockRequest = {
      transferId: 'test-transfer-id',
      name: 'Test Transfer',
      description: 'Test Description',
      source: {
        environmentId: 'source-env',
        items: [
          {
            id: 'item1',
            name: 'Test Item',
            itemPath: '/sitecore/content/test',
            includeChildren: true,
          },
        ],
      },
      target: {
        environmentId: 'target-env',
      },
      options: {
        conflictResolution: 'OverrideExistingItem',
      },
    };

    // @ts-expect-error
    mockClient.query.mockReset();
    // @ts-expect-error
    mockClient.mutate.mockReset();
    // Default mock for query to always return headers
    // @ts-expect-error
    mockClient.query.mockResolvedValue({
      data: {},
      error: undefined,
      request: {},
      response: {
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Disposition': '' }),
      },
      isSuccess: true,
      status: 'success',
      isLoading: false,
      isError: false,
    });
  });

  describe('createContentTransfer', () => {
    const mockDataTrees = [
      {
        itemPath: '/sitecore/content/test',
        scope: 'ItemAndDescendants' as const,
        mergeStrategy: 'OverrideExistingItem' as const,
      },
    ];

    test('successfully creates content transfer', async () => {
      const responseData = { ok: true, status: 200, statusText: 'OK', id: 'test-transfer-id' };
      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce({
        response: responseData,
        data: responseData,
      });

      const result = await createContentTransfer(mockClient as ClientSDK, mockRequest, mockDataTrees);

      expect(result).toEqual({ id : responseData?.id });
      expect(mockClient.mutate).toHaveBeenCalledWith(
        'xmc.contentTransfer.createContentTransfer',
        expect.objectContaining({
          params: {
            body: {
              configuration: { dataTrees: mockDataTrees },
              transferId: mockRequest.transferId,
            },
            query: {
              sitecoreContextId: mockRequest.source?.environmentId,
            },
          },
        })
      );
    });

    test('handles error during content transfer creation', async () => {
      // @ts-expect-error
      mockClient.mutate.mockRejectedValueOnce(new Error('Creation failed'));

      await expect(
        createContentTransfer(mockClient as ClientSDK, mockRequest, mockDataTrees)
      ).rejects.toThrow('Creation failed');
    });
  });

  describe('getContentTransfer', () => {
    test('successfully gets content transfer status', async () => {
      const mockStatusResult: ContentTransferStatusResult = {
        State: 'InProgress',
        ChunkSetsMetadata: [],
      };

      // @ts-expect-error
      mockClient.query.mockResolvedValueOnce({
        data: {
          data: mockStatusResult,
        },
        isSuccess: true,
        status: 'success',
        isLoading: false,
        isError: false,
      });

      const result = await getContentTransfer(mockClient as ClientSDK, mockRequest, 'test-transfer-id');

      expect(result).toEqual(mockStatusResult);
      expect(mockClient.query).toHaveBeenCalledWith(
        'xmc.contentTransfer.getContentTransferStatus',
        expect.objectContaining({
          params: {
            path: { transferId: 'test-transfer-id' },
            query: {
              sitecoreContextId: mockRequest.source?.environmentId,
            },
          },
        })
      );
    });
  });

  describe('deleteContentTransfer', () => {
    test('successfully deletes content transfer', async () => {
      const mockSdkResult = {
        data: {},
        error: undefined,
        request: new Request('http://test.com/delete'),
        response: new Response(null, { status: 204 }),
        isSuccess: true,
        status: 'success' as const,
        isLoading: false,
        isError: false,
      };

      // Mock for the first call (source)
      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce(mockSdkResult);
      // Mock for the second call (target)
      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce(mockSdkResult);

      await deleteContentTransfer(mockClient as ClientSDK, mockRequest, 'test-transfer-id');

      expect(mockClient.mutate).toHaveBeenCalledTimes(2);
      expect(mockClient.mutate).toHaveBeenCalledWith(
        'xmc.contentTransfer.deleteContentTransfer',
        expect.objectContaining({
          params: {
            path: { transferId: 'test-transfer-id' },
            query: { sitecoreContextId: mockRequest.source?.environmentId },
          },
        })
      );
    });
  });

  describe('saveChunk', () => {
    test('successfully saves chunk', async () => {
      const mockBlob = new Blob(['test data']);
      const mockSdkResult = {
        data: {},
        error: undefined,
        request: {},
        response: {
          ok: true,
          status: 204,
          statusText: 'No Content',
        },
        isSuccess: true,
        status: 'success' as const,
        isLoading: false,
        isError: false,
      };

      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce(mockSdkResult);

      await saveChunk(mockClient as ClientSDK, mockRequest, 'test-transfer-id', mockBlob, 'chunk-set-1', 0, false);

      expect(mockClient.mutate).toHaveBeenCalledWith(
        'xmc.contentTransfer.saveChunk',
        expect.objectContaining({
          params: {
            body: mockBlob,
            path: {
              transferId: 'test-transfer-id',
              chunksetId: 'chunk-set-1',
              chunkId: 0,
            },
            query: {
              isMedia: false,
              sitecoreContextId: mockRequest.target?.environmentId,
            },
          },
        })
      );
    });
  });

  describe('completeChunkSet', () => {
    test('successfully completes chunk set', async () => {
      const mockSdkResult = {
        data: { ContentTransferFileName: 'test-file.xml' },
        error: undefined,
        request: {},
        response: { ok: true, status: 200 },
        isSuccess: true,
        status: 'success' as const,
        isLoading: false,
        isError: false,
      };

      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce(mockSdkResult);

      const result = await completeChunkSet(mockClient as ClientSDK, mockRequest, 'test-transfer-id', 'chunk-set-1');

      expect(result).toBe('test-file.xml');
      expect(mockClient.mutate).toHaveBeenCalledWith(
        'xmc.contentTransfer.completeChunkSetTransfer',
        {
          params: {
            path: {
              chunksetId: 'chunk-set-1',
              transferId: 'test-transfer-id',
            },
            query: {
              sitecoreContextId: mockRequest.target?.environmentId,
            },
          },
        }
      );
    });
  });

  describe('getBlobState', () => {
    test('successfully gets blob state', async () => {
      const mockBlobState: BlobStatusResult = {
        BlobState: BlobState.Transferred
      };

      // @ts-expect-error
      mockClient.query.mockResolvedValueOnce({
        data: {
          data : mockBlobState,
        },
        isSuccess: true,
        status: 'success',
        isLoading: false,
        isError: false,
      });

      const result = await getBlobState(mockClient as ClientSDK, mockRequest, 'test-file.xml');

      expect(result).toEqual(mockBlobState);
      expect(mockClient.query).toHaveBeenCalledWith(
        'xmc.contentTransfer.getBlobState',
        expect.objectContaining({
          params: {
            query: {
              fileName: 'test-file.xml',
              sitecoreContextId: mockRequest.target?.environmentId,
            },
          },
        })
      );
    });
  });

  describe('consumeFile', () => {
    test('successfully consumes file', async () => {
      const mockSdkResult = {
        data: { success: true },
        error: undefined,
        request: {},
        response: { ok: true, status: 200 },
        isSuccess: true,
        status: 'success' as const,
        isLoading: false,
        isError: false,
      };

      // @ts-expect-error
      mockClient.query.mockResolvedValueOnce(mockSdkResult);

      await consumeFile(mockClient as ClientSDK, mockRequest, 'test-file.xml');

      expect(mockClient.query).toHaveBeenCalledWith(
        'xmc.contentTransfer.consumeFile',
        expect.objectContaining({
          params: {
            query: {
              databaseName: 'master',
              fileName: 'blob://test-file.xml',
              sitecoreContextId: mockRequest.target?.environmentId,
            },
          },
        })
      );
    });
  });

  describe('executeMutationCall', () => {
    test('successfully executes mutation with schema validation', async () => {
      const responseData = {
        ContentTransferFileName: 'test-file.xml',
      };
      // @ts-expect-error
      mockClient.mutate.mockResolvedValueOnce({
        data: responseData,
        error: undefined,
        request: new Request('http://test.com/mutation'),
        response: new Response(JSON.stringify(responseData), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      });

      const result = await executeMutationCall(
        mockClient as ClientSDK,
        'xmc.contentTransfer.completeChunkSetTransfer',
        {
          path: { 
            transferId: 'test-transfer-id',
            chunksetId: 'chunk-set-1'
          },
          query: { sitecoreContextId: 'env1' },
        }
      );

      expect(result).toEqual({
        data: responseData,
        error: undefined,
        request: new Request('http://test.com/mutation'),
        response: new Response(JSON.stringify(responseData), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      });
    });

    test('handles validation error', async () => {
      // @ts-expect-error
      mockClient.mutate.mockImplementationOnce(() => { throw new Error('Validation failed'); });

      await expect(
        executeMutationCall(
          mockClient as ClientSDK,
          'xmc.contentTransfer.completeChunkSetTransfer',
          {
            path: { 
              transferId: 'test-transfer-id',
              chunksetId: 'chunk-set-1'
            },
            query: { sitecoreContextId: 'env1' },
          }
        )
      ).rejects.toThrow('Validation failed');
    });
  });

  describe('executeQueryCall', () => {
    test('successfully executes query', async () => {
      const responseData = { State: 'Completed' };
      const mockSdkResult = {
        data: responseData,
        error: undefined,
        request: new Request('http://test.com/querycall'),
        response: new Response(JSON.stringify(responseData)),
        isSuccess: true,
        status: 'success' as const,
        isLoading: false,
        isError: false,
        refetch: vi.fn().mockResolvedValue({
          data: responseData,
          error: undefined,
          request: new Request('http://test.com/querycall'),
          response: new Response(JSON.stringify(responseData)),
          isSuccess: true, status: 'success' as const, isLoading: false, isError: false,
        }),
      };

      // @ts-expect-error
      mockClient.query.mockResolvedValueOnce(mockSdkResult);

      const result = await executeQueryCall(
        mockClient as ClientSDK,
        'xmc.contentTransfer.getContentTransferStatus',
        {
          path: { transferId: 'test-transfer-id' },
          query: { sitecoreContextId: 'env1' },
        }
      );

      expect(result).toEqual(responseData);
    });

    test('handles query error', async () => {
      const mockResponse = {
        isSuccess: false,
        data: undefined,
        error: new Error('Query failed'),
        request: new Request('http://test.com/querycall-error'),
        response: new Response(null, { status: 500 }),
        status: 'error' as const,
        isLoading: false,
        isError: true,
        refetch: vi.fn().mockResolvedValue({
          data: undefined,
          error: new Error('Query failed'),
          request: new Request('http://test.com/querycall-error'),
          response: new Response(null, { status: 500 }),
          isSuccess: false, status: 'error' as const, isLoading: false, isError: true,
        }),
      };

      // @ts-expect-error
      mockClient.query.mockResolvedValueOnce(mockResponse);

      await expect(
        executeQueryCall(
          mockClient as ClientSDK,
          'xmc.contentTransfer.getContentTransferStatus',
          {
            path: { transferId: 'test-transfer-id' },
            query: { sitecoreContextId: 'env1' },
          }
        )
      ).rejects.toThrow('Query failed');
    });
  });
}); 