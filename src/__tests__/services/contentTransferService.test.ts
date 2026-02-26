import {
  processContentTransfer,
  startContentTransfer,
  pollContentTransfer,
  processChunks,
  getConsumedTransferFilesState,
} from '../../services/contentTransferService';
import {
  type ContentTransferRequest,
  type ContentTransferResult,
  type ContentTransferStatusResult,
  type GetChunkResult,
  type BlobStatusResult,
  BlobState,
} from '../../types/contentTransfer';
import { describe, test, expect, vi, beforeEach, afterEach, Mock } from 'vitest';
import { ClientSDK } from '@sitecore-marketplace-sdk/client';
import * as sdkClientService from '../../services/sdkClientService';

// Mock the SDK client service including client initialization
vi.mock('../../services/sdkClientService', () => {
  const mockClient = {
    mutate: vi.fn(),
    query: vi.fn(),
  };

  return {
    createContentTransfer: vi.fn(),
    deleteContentTransfer: vi.fn(),
    getContentTransfer: vi.fn(),
    getChunk: vi.fn(),
    saveChunk: vi.fn(),
    completeChunkSet: vi.fn(),
    getBlobState: vi.fn(),
    consumeFile: vi.fn(),

    // Mock the client initialization function to return the mock client
    createClient: vi.fn(() => mockClient),
  };
});

describe('Content Transfer Service', () => {
  let mockClient: ClientSDK;
  let mockRequest: ContentTransferRequest;
  let originalConsoleError: typeof console.error;

  beforeEach(() => {
    originalConsoleError = console.error;
    console.error = vi.fn();
    mockClient = {
      mutate: vi.fn(),
      query: vi.fn(),
    } as unknown as ClientSDK;

    afterEach(() => {
      console.error = originalConsoleError;
    });
    
    mockRequest = {
      transferId: 'test-transfer-id',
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

    // Reset all mocks
    vi.clearAllMocks();
  });

  describe('processContentTransfer', () => {
    const mockTransferResult: ContentTransferResult & { ChunkSetsMetadata?: any[] } = {
      id: 'test-transfer-id',
      StartTime: new Date().toISOString(),
      TotalCount: 0,
      ProcessedCount: 0,
      SkippedCount: 0,
      FailedCount: 0,
      Items: [],
      State: 'InProgress',
      ChunkSetsMetadata: [],
    };

    test('successfully processes content transfer', async () => {
      (sdkClientService.createContentTransfer as Mock).mockResolvedValueOnce(mockTransferResult);
      (sdkClientService.deleteContentTransfer as Mock).mockResolvedValueOnce(undefined);

      (sdkClientService.getContentTransfer as Mock)
        .mockResolvedValueOnce({ State: 'InProgress', ChunkSetsMetadata: [] })
        .mockResolvedValueOnce({ State: 'Completed', ChunkSetsMetadata: [] });

      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(console, 'log').mockImplementation(() => {});

      (mockClient.query as unknown as Mock).mockResolvedValueOnce({
        data: { data: { ...mockTransferResult, ChunkSetsMetadata: [] } },
        error: undefined,
        status: 'success',
        isLoading: false,
        isError: false,
        isSuccess: true,
        refetch: vi.fn(),
      });

      (mockClient.query as unknown as Mock).mockResolvedValueOnce({
        data: { data: { items: [{ id: 'item1', status: 'Success' }], ChunkSetsMetadata: [] } },
        error: undefined,
        status: 'success',
        isLoading: false,
        isError: false,
        isSuccess: true,
        refetch: vi.fn(),
      });

      const result = await processContentTransfer(mockClient, mockRequest, vi.fn());

      expect(result).toEqual(
        expect.objectContaining({
          State: 'Completed',
          FailedCount: 0,
          Items: [],
          ProcessedCount: 0,
          SkippedCount: 0,
          ChunkSetsMetadata: [],
        })
      );
      expect(sdkClientService.createContentTransfer).toHaveBeenCalledWith(
        mockClient,
        mockRequest,
        expect.any(Array)
      );
      expect(sdkClientService.deleteContentTransfer).toHaveBeenCalledWith(
        mockClient,
        mockRequest,
        result.id
      );
    });

    test('handles error during content transfer', async () => {
      (sdkClientService.createContentTransfer as Mock).mockRejectedValueOnce(new Error('Transfer failed'));

      vi.spyOn(console, 'error').mockImplementation(() => {});

      await expect(processContentTransfer(mockClient, mockRequest, vi.fn())).rejects.toThrow('Transfer failed');
    });
  });

  describe('startContentTransfer', () => {
    test('successfully starts content transfer', async () => {
      const mockResult: ContentTransferResult = {
        id: 'test-transfer-id',
        StartTime: new Date().toISOString(),
        TotalCount: 0,
        ProcessedCount: 0,
        SkippedCount: 0,
        FailedCount: 0,
        Items: [],
        State: 'InProgress',
      };

      (sdkClientService.createContentTransfer as Mock).mockResolvedValueOnce(mockResult);

      const result = await startContentTransfer(mockClient, mockRequest);

      expect(result).toEqual({
        ...mockResult,
        id: mockRequest.transferId,
        StartTime: expect.any(String),
      });
      expect(sdkClientService.createContentTransfer).toHaveBeenCalledWith(
        mockClient,
        mockRequest,
        expect.arrayContaining([
          expect.objectContaining({
            itemPath: '/sitecore/content/test',
            scope: 'ItemAndDescendants',
            mergeStrategy: 'OverrideExistingItem',
          }),
        ])
      );
    });

    test('handles start transfer failure', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});

      (sdkClientService.createContentTransfer as Mock).mockRejectedValueOnce(new Error('Start transfer failed'));

      await expect(startContentTransfer(mockClient, mockRequest)).rejects.toThrow('Start transfer failed');
    });
  });

  describe('pollContentTransfer', () => {
    const mockStatusResult: ContentTransferStatusResult = {
      State: 'Completed',
      ChunkSetsMetadata: [],
    };

    test('successfully polls until completion', async () => {
      (sdkClientService.getContentTransfer as Mock)
        .mockResolvedValueOnce({ State: 'InProgress', ChunkSetsMetadata: [] })
        .mockResolvedValueOnce({ State: 'InProgress', ChunkSetsMetadata: [] })
        .mockResolvedValueOnce(mockStatusResult);

      const result = await pollContentTransfer(
        mockClient,
        mockRequest,
        {
          id: 'test-transfer-id',
          StartTime: new Date().toISOString(),
          TotalCount: 0,
          ProcessedCount: 0,
          SkippedCount: 0,
          FailedCount: 0,
          Items: [],
          State: 'InProgress',
        },
        100,
        5,
        vi.fn()
      );

      expect(result).toEqual(mockStatusResult);
      expect(sdkClientService.getContentTransfer).toHaveBeenCalledTimes(3);
    });

    test('handles polling timeout', async () => {
      (sdkClientService.getContentTransfer as Mock).mockResolvedValue({ State: 'InProgress', ChunkSetsMetadata: [] });

      await expect(
        pollContentTransfer(
          mockClient,
          mockRequest,
          {
            id: 'test-transfer-id',
            StartTime: new Date().toISOString(),
            TotalCount: 0,            
            ProcessedCount: 0,
            SkippedCount: 0,
            FailedCount: 0,
            Items: [],
            State: 'InProgress',
          },
          100,
          2,
          vi.fn()
        )
      ).rejects.toThrow('Polling timed out after 2 attempts');
    });
  });

  describe('processChunks', () => {
    const mockStatusResult: ContentTransferStatusResult = {
      State: 'Completed',
      ChunkSetsMetadata: [
        {
          ChunkSetId: 'chunk-set-1',
          ChunkCount: 2,
          TotalItemCount: 10,
        },
      ],
    };

    test('successfully processes chunks', async () => {
      const mockChunkResult: GetChunkResult = {
        ItemsProcessed: 5,
        ItemsSkipped: 0,
        Blob: new Blob(['test-blob']),
        IsMedia: false,
      };

      (sdkClientService.getChunk as Mock).mockResolvedValue(mockChunkResult);
      (sdkClientService.saveChunk as Mock).mockResolvedValue(undefined);
      (sdkClientService.completeChunkSet as Mock).mockResolvedValue('test-file.xml');
      (sdkClientService.consumeFile as Mock).mockResolvedValue(undefined);

      const transferResult: ContentTransferResult = {
        id: 'test-transfer-id',
        StartTime: new Date().toISOString(),
        TotalCount: 0,        
        ProcessedCount: 0,
        SkippedCount: 0,
        FailedCount: 0,
        Items: [],
        State: 'InProgress',
      };

      const results = await processChunks(mockClient, mockRequest, mockStatusResult, transferResult, vi.fn());

      expect(results).toEqual([{ Filename: 'test-file.xml', ProcessedItemsCount: 10, SkippedItemsCount: 0, TotalItemsCount: 10 }]);
      expect(sdkClientService.getChunk).toHaveBeenCalledTimes(2);
      expect(sdkClientService.saveChunk).toHaveBeenCalledTimes(2);
      expect(sdkClientService.completeChunkSet).toHaveBeenCalledTimes(1);
      expect(sdkClientService.consumeFile).toHaveBeenCalledTimes(1);
    });

    test('handles chunk processing failure', async () => {
      vi.spyOn(console, 'log').mockImplementation(() => {});

      (sdkClientService.getChunk as Mock).mockRejectedValueOnce(new Error('Chunk processing failed'));

      const result = await processChunks(
        mockClient,
        mockRequest,
        mockStatusResult,
        {
          id: 'test-transfer-id',
          StartTime: new Date().toISOString(),
          TotalCount: 0,          
          ProcessedCount: 0,
          SkippedCount: 0,
          FailedCount: 0,
          Items: [],
          State: 'InProgress',
        },
        vi.fn()
      );
      expect(result).toEqual([]);
    });
  });

  describe('getConsumedTransferFilesState', () => {
    test('successfully tracks file states', async () => {
      const mockBlobStates: BlobStatusResult[] = [
        { BlobState: BlobState.TransferredWithErrors },
        { BlobState: BlobState.Transferred },
        { BlobState: BlobState.Consumed },
      ];

      (sdkClientService.getBlobState as Mock)
        .mockResolvedValueOnce(mockBlobStates[0])
        .mockResolvedValueOnce(mockBlobStates[1])
        .mockResolvedValueOnce(mockBlobStates[2]);

      const results = await getConsumedTransferFilesState(mockClient, mockRequest, [{Filename: 'file1.xml', ProcessedItemsCount: 0, SkippedItemsCount: 0, TotalItemsCount: 0}, {Filename: 'file2.xml', ProcessedItemsCount: 0, SkippedItemsCount: 0, TotalItemsCount: 0}], 100);

      expect(results).toEqual([
        { Filename: 'file1.xml', State: 'TransferredWithErrors' },
        { Filename: 'file2.xml', State: 'Transferred' },
      ]);
      expect(sdkClientService.getBlobState).toHaveBeenCalledTimes(2);
    });

    test('handles errors during status checks', async () => {
      (sdkClientService.getBlobState as Mock)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ BlobState: 'Transferred' });

      const results = await getConsumedTransferFilesState(mockClient, mockRequest, [{Filename: 'file1.xml', ProcessedItemsCount: 0, SkippedItemsCount: 0, TotalItemsCount: 0}, {Filename: 'file2.xml', ProcessedItemsCount: 0, SkippedItemsCount: 0, TotalItemsCount: 0}], 100);

      expect(results).toEqual([
        { Filename: 'file1.xml', State: 'Consumed' },
        { Filename: 'file2.xml', State: 'Error' },
      ]);
    });
  });
});
