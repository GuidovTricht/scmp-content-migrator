// Utility functions for content manipulation

import type { ContentItem, GraphQLContentItem } from "../types"

/**
 * Parses a GraphQL content item into our internal ContentItem format
 */
export const parseContentItem = (item: GraphQLContentItem): ContentItem => {
  return {
    id: item.id,
    itemPath: item.path,
    name: item.name,
    templateId: item.template?.id,
    templateName: item.template?.name,
    hasChildren: item?.children ? item?.children?.total > 0 : false,
    isLoaded: item.children ? item.children?.results?.length > 0 : false,
    children: item.children?.results?.map(parseContentItem) || [],
    siteId: item.children?.results?.[0]?.id,
  }
}

/**
 * Finds an item in the content tree by ID
 */
export const findItemById = (items: ContentItem[], id: string): ContentItem | undefined => {
  for (const item of items) {
    if (item.id === id) {
      return item
    }
    if (item.children && item.children.length > 0) {
      const found = findItemById(item.children, id)
      if (found) {
        return found
      }
    }
  }
  return undefined
}

/**
 * Updates an item in the content tree
 */
export const updateItemInTree = (
  items: ContentItem[],
  itemId: string,
  updateFn: (item: ContentItem) => ContentItem,
): ContentItem[] => {
  return items.map((item) => {
    if (item.id === itemId) {
      return updateFn(item)
    }
    if (item.children && item.children.length > 0) {
      return {
        ...item,
        children: updateItemInTree(item.children, itemId, updateFn),
      }
    }
    return item
  })
}

