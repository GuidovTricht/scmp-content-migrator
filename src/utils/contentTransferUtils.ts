import { BlobState, type ContentTransferStatusResult } from "../types/contentTransfer";

/**
 * Checks if a blob state is in a terminal/complete state.
 * @param blobState The blob state string
 * @returns True if the state is terminal, false otherwise
 */
export function isStatusComplete(blobState?: string): boolean {
  return (
    blobState === BlobState.Transferred ||
    blobState === BlobState.Consumed ||
    blobState === BlobState.TransferredWithErrors
  );
}

/**
 * Sums the total items in all chunk sets of a transfer status result.
 * @param statusResult The content transfer status result
 * @returns The total item count
 */
export function sumChunkSetTotalItems(statusResult: ContentTransferStatusResult): number {
  return statusResult?.ChunkSetsMetadata?.reduce((sum, chunkset) => sum + chunkset.TotalItemCount, 0);
}

/**
 * Gets the current date/time as an ISO string.
 * @returns The current date/time in ISO format
 */
export function getCurrentIsoDate(): string {
  return new Date().toISOString();
} 