import { ConflictResolutionStrategy, ContentItem, TransferScope } from "./content";

/**
 * Options for content transfer operations.
 */
export interface ContentTransferOptions {
  conflictResolution: "OverrideExistingItem" | "KeepExistingItem" | "LatestWin" | "OverrideExistingTree";
}

/**
 * Request structure for initiating a content transfer.
 */
export interface ContentTransferRequest {
  transferId?: string;
  name?: string;
  description?: string;
  source?: {
    environmentId?: string;
    items?: ContentItem[];
  };
  target?: {
    environmentId?: string;
  };
  options: ContentTransferOptions;
}

// ===================== Transfer Status & Result Types =====================

/**
 * Possible statuses for a content transfer.
 */
export type ContentTransferStatus = "NotStarted" | "InProgress" | "Completed" | "Failed" | "Cancelled" | "PartialSuccess";

/**
 * Result for a single item in a content transfer.
 */
export interface ContentTransferItemResult {
  id: string;
  name: string;
  state: "transferred" | "skipped" | "failed";
  message?: string;
}

/**
 * Overall result of a content transfer operation.
 */
export interface ContentTransferResult {
  id: string;
  State: ContentTransferStatus;
  StartTime: string;
  EndTime?: string;
  TotalCount: number;
  ProcessedCount: number;
  SkippedCount: number;
  FailedCount: number;
  Items: ContentTransferItemResult[];
  Error?: string;
  Message?: string;
  PercentageComplete?: number;
}

/**
 * Status result for a content transfer, including chunk metadata.
 */
export interface ContentTransferStatusResult {
  State: ContentTransferStatus;
  ChunkSetsMetadata: ChunkSetMetadata[];
}

// ===================== Chunk-Related Types =====================

/**
 * Metadata for a chunk set in a content transfer.
 */
export interface ChunkSetMetadata {
  ChunkSetId: string;
  ChunkCount: number;
  TotalItemCount: number;
}

/**
 * Result for a single chunk retrieval operation.
 */
export interface GetChunkResult {
  Blob: Blob;
  IsMedia: boolean;
  ItemsProcessed: number;
  ItemsSkipped: number;
}

// ===================== Blob-Related Types =====================

/**
 * Status result for a blob in a content transfer.
 */
export interface BlobStatusResult {
  BlobState: BlobState;
}

/**
 * Information about a consumed file in a content transfer.
 */
export interface ConsumedFile {
  Filename: string;
  TotalItemsCount: number;
  SkippedItemsCount: number;
  ProcessedItemsCount: number;
}

/**
 * Result for a blob in a content transfer.
 */
export interface BlobResult {
  Filename: string;
  State: BlobState;
}

/**
 * Possible states for a blob in a content transfer.
 */
export enum BlobState {
  Unknown = "Unknown",
  Uploading = "Uploading",
  Uploaded = "Uploaded",
  Initializing = "Initializing",
  Error = "Error",
  Consumed = "Consumed",
  Transferred = "Transferred",
  TransferredWithErrors = "TransferredWithErrors",
  Discarded = "Discarded",
  ValidationFailed = "ValidationFailed"
}

// ===================== Data Tree Types =====================

/**
 * Item in a data tree for content transfer.
 */
export interface DataTreeItem {
  itemPath: string;
  scope: TransferScope;
  mergeStrategy: ConflictResolutionStrategy;
}

/**
 * Array of data tree items for content transfer.
 */
export type DataTrees = DataTreeItem[];
