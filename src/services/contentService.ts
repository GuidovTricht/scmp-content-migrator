// Service for content-related API calls

import type { ClientSDK } from "@sitecore-marketplace-sdk/client";
import type { ContentItem, GraphQLContentItem, GraphQLResult, Environment } from "../types";
import { parseContentItem } from "../utils/contentUtils";

/**
 * Builds a GraphQL search query for a given variable name.
 * @param paramName The variable name to use in the query
 * @returns The GraphQL query string
 */
function buildSearchQuery(paramName: string): string {
  return `
    query Search ($${paramName}: String!) {
      search(
        where: {
          AND:[
            {
              name: "_parent"
              value: $${paramName}
              operator: EQ
            },
            { name: "_language", value: "en" }
          ]
        }
        orderBy: { name: "__Display name", direction: ASC }
        first: 100
      ) {
        total
        results {
          id
          name
          path
          children {
            total
          }
        }
      }
    }
  `;
}

/**
 * Performs a GraphQL search for content items by parent item ID.
 * @param client The Sitecore Marketplace SDK client
 * @param itemId The parent item ID
 * @param contextId The Sitecore context ID
 * @returns The GraphQLResult or undefined
 * @throws If the client call fails
 */
async function fetchContentSearch(
  client: ClientSDK,
  itemId: string,
  contextId: string
): Promise<GraphQLResult | undefined> {
  const query = buildSearchQuery('itemId');
  const result = await client.mutate("xmc.preview.graphql", {
    params: {
      body: {
        query,
        variables: { itemId }
      },
      query: {
        sitecoreContextId: contextId,
      },
    },
  });
  return result?.data?.data?.search as GraphQLResult;
}

/**
 * Fetches the initial content tree with 2 levels.
 * @param client The Sitecore Marketplace SDK client
 * @param itemId The root item path to fetch
 * @param contextId The Sitecore context ID
 * @returns A promise resolving to an array of ContentItem
 * @throws If the root item is not found or the client call fails
 */
export const fetchContentTree = async (
  client: ClientSDK,
  itemId: string,
  contextId: string
): Promise<ContentItem[]> => {
  try {
    const rootItem = await fetchContentSearch(client, itemId, contextId);
    if (!rootItem) throw new Error("Failed to fetch content tree: Root item not found");

    const realRootItem: GraphQLContentItem = {
      id: itemId,
      name: "sitecore",
      path: "/sitecore",
      children: {
        results: rootItem?.results ?? [],
        total: rootItem?.total ?? 0
      }
    };
    return [parseContentItem(realRootItem)];
  } catch (error) {
    console.error("Failed to fetch content tree:", error);
    throw error;
  }
};

/**
 * Fetches environments from application context.
 * @param client The Sitecore Marketplace SDK client
 * @returns A promise resolving to an array of Environment
 * @throws If the client call fails
 */
export const fetchEnvironments = async (
  client: ClientSDK
): Promise<Environment[]> => {
  try {
    const context = await client.query("application.context");
    return (context?.data?.resources as unknown as Environment[]) ?? [];
  } catch (error) {
    console.error("Failed to fetch environments:", error);
    throw error;
  }
};

/**
 * Fetches children for a specific content item.
 * @param client The Sitecore Marketplace SDK client
 * @param itemId The item ID to fetch children for
 * @param contextId The Sitecore context ID
 * @returns A promise resolving to an array of ContentItem
 * @throws If the client call fails
 */
export const fetchItemChildren = async (
  client: ClientSDK,
  itemId: string,
  contextId: string
): Promise<ContentItem[]> => {
  try {
    const parentItem = await fetchContentSearch(client, itemId, contextId);
    if (!parentItem?.results) return [];
    return parentItem.results.map(parseContentItem);
  } catch (error) {
    console.error("Failed to fetch child items:", error);
    throw error;
  }
};

/**
 * Fetches site collections for an environment.
 * @param client The Sitecore Marketplace SDK client
 * @param contextId The Sitecore context ID
 * @returns A promise resolving to an array of site collections (any[])
 * @throws If the client call fails
 */
export const fetchSiteCollections = async (
  client: ClientSDK,
  contextId: string
): Promise<any[]> => {
  try {
    const collections = await client.query("xmc.xmapp.listCollections", {
      params: {
        query: {
          sitecoreContextId: contextId,
        },
      },
    });

    return collections?.data?.data ?? [];
  } catch (error) {
    console.error(`Failed to fetch site collections:`, error);
    throw error;
  }
};

/**
 * Fetches sites for a site collection.
 * @param client The Sitecore Marketplace SDK client
 * @param contextId The Sitecore context ID
 * @param siteCollectionId The site collection ID
 * @returns A promise resolving to an array of sites (any[])
 * @throws If the client call fails
 */
export const fetchSites = async (
  client: ClientSDK,
  contextId: string,
  siteCollectionId: string
): Promise<any[]> => {
  try {
    const sites = await client.query("xmc.xmapp.listCollectionSites", {
      params: {
        path: {
          collectionId: siteCollectionId,
        },
        query: {
          sitecoreContextId: contextId,
        },
      },
    });

    return sites?.data?.data ?? [];
  } catch (error) {
    console.error("Failed to fetch sites:", error);
    throw error;
  }
};
