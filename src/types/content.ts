// Types related to content items and content tree

// Types for Content Transfer API based on the schema
export type TransferScope = "SingleItem" | "ItemAndDescendants";

export type TransferMergeStrategy = 
  | "OverrideExistingItem" 
  | "KeepExistingItem" 
  | "LatestWin" 
  | "OverrideExistingTree";

export interface ContentItem {
  id: string
  name: string
  templateId?: string
  templateName?: string
  children?: ContentItem[]
  hasChildren?: boolean
  isLoaded?: boolean
  siteId?: string
  itemPath?: string
  includeChildren?: boolean
  scope?: TransferScope;
  mergeStrategy?: TransferMergeStrategy;
}

export interface GraphQLResult {
  total: number
  results: GraphQLContentItem[]
}

export interface GraphQLContentItem {
  id: string
  path: string
  name: string
  template?: {
    id: string
    name: string
  }
  children?: {
    results: GraphQLContentItem[]
    pageInfo?: {
      endCursor?: string
      hasNext?: boolean
    }
    total: number
  }
}

export type ConflictResolutionStrategy =
  | "OverrideExistingItem"
  | "KeepExistingItem"
  | "LatestWin"
  | "OverrideExistingTree"

export interface TransferOptions {
  conflictResolution: ConflictResolutionStrategy
  includeChildren: boolean
}

export interface TransferResult {
  success: boolean
  transferredCount?: number
  skippedCount?: number
  overwrittenCount?: number
  items?: Array<{
    id: string
    name: string
    status: string
  }>
  error?: string
}
