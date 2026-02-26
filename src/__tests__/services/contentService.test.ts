import { describe, test, expect, beforeEach, afterEach, vi, Mock } from 'vitest';
import { ClientSDK } from '@sitecore-marketplace-sdk/client';
import {
  fetchContentTree,
  fetchEnvironments,
  fetchItemChildren,
  fetchSiteCollections,
  fetchSites,
} from '../../services/contentService';

// Mock the SDK client
const mockClient = {
  query: vi.fn() as Mock,
  mutate: vi.fn() as Mock,
} as unknown as ClientSDK;

describe('Content Service', () => {
  let errorSpy: any;
  let originalConsoleError: typeof console.error;

  beforeEach(() => {
    vi.clearAllMocks();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    originalConsoleError = console.error;
    console.error = vi.fn();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    console.error = originalConsoleError;
  });

  describe('fetchContentTree', () => {
    test('should fetch content tree successfully', async () => {
      const mockResponse = {
        data: {
          data: {
            search: {
              id: 'root',
              name: 'Root Item',
              path: '/sitecore/content',
              total: 1,
              results: [
                {
                  id: '1',
                  name: 'Item 1',
                  path: '/sitecore/content/Item 1',
                  template: { id: 'template1', name: 'Template 1' },
                  children: { total: 0, results: [] },
                },
              ],
            },
          },
        },
      };
      (mockClient.mutate as unknown as Mock).mockResolvedValue(mockResponse);
      const result = await fetchContentTree(mockClient, 'root', 'context1');
      expect(result).toEqual([
        expect.objectContaining({
          id: 'root',
          name: 'sitecore',
          itemPath: '/sitecore',
          hasChildren: true,
          isLoaded: true,
          children: [
            expect.objectContaining({
              id: '1',
              name: 'Item 1',
              itemPath: '/sitecore/content/Item 1',
              templateId: 'template1',
              templateName: 'Template 1',
              hasChildren: false,
              isLoaded: false,
              children: [],
              siteId: undefined,
            }),
          ],
          siteId: '1',
        }),
      ]);
      expect(mockClient.mutate).toHaveBeenCalled();
    });
    test('should handle network errors', async () => {
      (mockClient.mutate as unknown as Mock).mockRejectedValue(new Error('Network error'));
      await expect(fetchContentTree(mockClient, 'root', 'context1')).rejects.toThrow('Network error');
    });
  });

  describe('fetchEnvironments', () => {
    test('should fetch environments successfully', async () => {
      const mockResponse = {
        data: {
          resources: [
            {
              id: 'env1',
              name: 'Environment 1',
              url: 'https://env1.example.com',
            },
          ],
        },
      };
      (mockClient.query as unknown as Mock).mockResolvedValue(mockResponse);
      const result = await fetchEnvironments(mockClient);
      expect(result).toEqual(mockResponse.data.resources);
      expect(mockClient.query).toHaveBeenCalledWith('application.context');
    });
    test('should handle network errors', async () => {
      (mockClient.query as unknown as Mock).mockRejectedValue(new Error('Network error'));
      await expect(fetchEnvironments(mockClient)).rejects.toThrow('Network error');
    });
  });

  describe('fetchItemChildren', () => {
    test('should fetch item children successfully', async () => {
      const mockResponse = {
        data: {
          data: {
            search: {
              results: [
                {
                  id: 'child1',
                  name: 'Child 1',
                  path: '/sitecore/content/Item 1/Child 1',
                  template: { id: 'template1', name: 'Template 1' },
                  children: { total: 0, results: [] },
                },
              ],
            },
          },
        },
      };
      (mockClient.mutate as unknown as Mock).mockResolvedValue(mockResponse);
      const result = await fetchItemChildren(mockClient, 'parent1', 'context1');
      expect(result).toEqual([
        expect.objectContaining({
          id: 'child1',
          name: 'Child 1',
          itemPath: '/sitecore/content/Item 1/Child 1',
          templateId: 'template1',
          templateName: 'Template 1',
          hasChildren: false,
          isLoaded: false,
          children: [],
          siteId: undefined,
        }),
      ]);
      expect(mockClient.mutate).toHaveBeenCalled();
    });
    test('should handle network errors', async () => {
      (mockClient.mutate as unknown as Mock).mockRejectedValue(new Error('Network error'));
      await expect(fetchItemChildren(mockClient, 'parent1', 'context1')).rejects.toThrow('Network error');
    });
  });

  describe('fetchSiteCollections', () => {
    test('should fetch site collections successfully', async () => {
      const mockResponse = {
        data: {
          data: [
            {
              id: 'sc1',
              name: 'Site Collection 1',
              path: '/sitecore/content/Site Collection 1',
            },
          ],
        },
      };
      (mockClient.query as unknown as Mock).mockResolvedValue(mockResponse);
      const result = await fetchSiteCollections(mockClient, 'context1');
      expect(result).toEqual(mockResponse.data.data);
      expect(mockClient.query).toHaveBeenCalled();
    });
    test('should handle network errors', async () => {
      (mockClient.query as unknown as Mock).mockRejectedValue(new Error('Network error'));
      await expect(fetchSiteCollections(mockClient, 'context1')).rejects.toThrow('Network error');
    });
  });

  describe('fetchSites', () => {
    test('should fetch sites successfully', async () => {
      const mockResponse = {
        data: {
          data: [
            {
              id: 'site1',
              name: 'Site 1',
              path: '/sitecore/content/Site 1',
            },
          ],
        },
      };
      (mockClient.query as unknown as Mock).mockResolvedValue(mockResponse);
      const result = await fetchSites(mockClient, 'context1', 'collection1');
      expect(result).toEqual(mockResponse.data.data);
      expect(mockClient.query).toHaveBeenCalled();
    });
    test('should handle network errors', async () => {
      (mockClient.query as unknown as Mock).mockRejectedValue(new Error('Network error'));
      await expect(fetchSites(mockClient, 'context1', 'collection1')).rejects.toThrow('Network error');
    });
  });
}); 