import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ChakraProvider } from '@chakra-ui/react';
import sitecoreTheme from '@sitecore/blok-theme';
import ContentTransferWizard from '../contentTransfer';
import { ClientSDK } from '@sitecore-marketplace-sdk/client';
import { vi, test, expect, describe, beforeEach, afterEach } from 'vitest';
import { ReactElement } from 'react';
import type { ContentItem } from '../types/content';
import type { Environment } from '../types';

// Mock the SDK
vi.mock('@sitecore-marketplace-sdk/client', () => ({
  ClientSDK: {
    init: vi.fn().mockResolvedValue({
      destroy: vi.fn(),
    }),
  },
}));

// Mock the services
vi.mock('../services/contentService', () => ({
  fetchEnvironments: vi.fn().mockResolvedValue([
    {
      context: { preview: 'env1', live: 'env1-live' },
      resourceId: 'env1',
      tenantName: 'Environment 1',
      tenantDisplayName: 'SC / Environment 1',
      tenantId: 'tenant-1',
      name: 'Environment 1',
    } as Environment,
  ]),
  fetchContentTree: vi.fn().mockResolvedValue([
    {
      id: 'item1',
      name: 'Item 1',
      path: '/item1',
      hasChildren: true,
      templateId: 'template1',
      templateName: 'Template 1',
      itemPath: '/item1',
      children: [
        {
          id: 'child1',
          name: 'Child 1',
          path: '/item1/child1',
          hasChildren: false,
          templateId: 'template2',
          templateName: 'Template 2',
          itemPath: '/item1/child1',
          children: [],
        } as ContentItem,
      ],
    } as ContentItem,
  ]),
  fetchItemChildren: vi.fn().mockResolvedValue([
    {
      id: 'child1',
      name: 'Child 1',
      path: '/item1/child1',
      hasChildren: false,
      templateId: 'template2',
      templateName: 'Template 2',
      itemPath: '/item1/child1',
    } as ContentItem,
  ]),
}));

vi.mock('../services/contentTransferService', () => ({
  processContentTransfer: vi.fn().mockResolvedValue({
    id: 'test-transfer-id',
    startTime: new Date().toISOString(),
    processedCount: 0,
    skippedCount: 0,
    failedCount: 0,
    items: [],
    State: 'InProgress',
  }),
}));

describe('ContentTransferWizard', () => {
  let originalConsoleError: typeof console.error;

  const renderComponent = (ui: ReactElement) => {
    return render(
      <ChakraProvider theme={sitecoreTheme}>
        <MemoryRouter>
          {ui}
        </MemoryRouter>
      </ChakraProvider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    originalConsoleError = console.error;
    console.error = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
  });

  test('initializes and renders the wizard', async () => {
    renderComponent(<ContentTransferWizard />);
    
    // Check if the wizard title is rendered
    await waitFor(() => {
      expect(screen.getByText(/Content Transfer/i)).toBeInTheDocument();
    });
    
    // Check if the first tab is active
    expect(screen.getByText('Source Environment')).toBeInTheDocument();
  });

  test('handles source environment selection', async () => {
    renderComponent(<ContentTransferWizard />);
    
    // Wait for environments to load and SDK initialization
    await waitFor(() => {
      expect(screen.getByText('SC / Environment 1')).toBeInTheDocument();
    });
    
    // Select source environment
    const sourceEnv = screen.getByText('SC / Environment 1');
    fireEvent.click(sourceEnv);

    // Click next button to go to Source Items tab
    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);
    
    // Verify content tree is loaded
    await waitFor(() => {
      expect(screen.getByText('Item 1')).toBeInTheDocument();
    });
  });

  test('handles navigation between tabs', async () => {
    renderComponent(<ContentTransferWizard />);
    
    // Wait for initial load and SDK initialization
    await waitFor(() => {
      expect(screen.getByText('Source Environment')).toBeInTheDocument();
    });
    
    // Click next button
    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);
    
    // Verify we're on the source selection tab
    await waitFor(() => {
      expect(screen.getByText('Source Items')).toBeInTheDocument();
    });
    
    // Click back button
    const backButton = screen.getByText('Back');
    fireEvent.click(backButton);
    
    // Verify we're back on the environment selection tab
    await waitFor(() => {
      expect(screen.getByText('Source Environment')).toBeInTheDocument();
    });
  });

  test('handles error during initialization', async () => {
    // Mock initialization failure
    (ClientSDK.init as unknown as import('vitest').Mock).mockRejectedValueOnce(new Error('Initialization failed'));
    
    renderComponent(<ContentTransferWizard />);
    
    // Verify error message is displayed
    await waitFor(() => {
      expect(screen.getByText(/Failed to initialize the client. Please refresh the page and try again./i)).toBeInTheDocument();
    });
  });
}); 