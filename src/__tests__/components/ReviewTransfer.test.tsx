import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi, describe } from 'vitest';
import ReviewTransfer from '../../components/ReviewTransfer';
import sitecoreTheme from '@sitecore/blok-theme';
import { ChakraProvider } from '@chakra-ui/react';
import { MemoryRouter } from 'react-router-dom';
import type { Environment } from '../../types';

// Mock the contentTransferService
vi.mock('../../services/contentTransferService', () => ({
  processContentTransfer: vi.fn(),
}));

const mockEnvironments: Environment[] = [
  {
    context: { preview: 'source-env', live: 'source-env-live' },
    resourceId: 'source-env',
    tenantId: 'tenant1',
    tenantName: 'Source Environment',
    tenantDisplayName: 'SC / Source Environment'
  },
  {
    context: { preview: 'target-env', live: 'target-env-live' },
    resourceId: 'target-env',
    tenantId: 'tenant2',
    tenantName: 'Target Environment',
    tenantDisplayName: 'SC / Target Environment'
  },
];

const mockSourceItems = [
  {
    id: 'item1',
    name: 'Test Item 1',
    hasChildren: true,
    includeChildren: true,
    template: 'Item',
    path: '/sitecore/content/test/item1',
  },
  {
    id: 'item2',
    name: 'Test Item 2',
    hasChildren: false,
    includeChildren: false,
    template: 'Item',
    path: '/sitecore/content/test/item2',
  },
];

const renderComponent = (props = {}) => {
  return render(
    <ChakraProvider theme={sitecoreTheme}>
      <MemoryRouter>
        <ReviewTransfer
          sourceItems={mockSourceItems}
          environments={mockEnvironments}
          sourceEnvironmentContextId="source-env"
          targetEnvironmentContextId="target-env"
          options={{
            conflictResolution: 'OverrideExistingItem',
          }}
          onTransfer={vi.fn()}
          isLoading={false}
          {...props}
        />
      </MemoryRouter>
    </ChakraProvider>
  );
};

describe('ReviewTransfer Component', () => {
  test('renders conflict resolution description', () => {
    renderComponent({
      options: { conflictResolution: 'OverrideExistingItem' },
    });
    expect(screen.getByText(/Override existing items in target environment/)).toBeInTheDocument();

    renderComponent({
      options: { conflictResolution: 'KeepExistingItem' },
    });
    expect(screen.getByText(/Keep existing items in target environment/)).toBeInTheDocument();

    renderComponent({
      options: { conflictResolution: 'LatestWin' },
    });
    expect(screen.getByText(/Use the most recently updated version/)).toBeInTheDocument();
  });

  test('handles unknown environment ID', () => {
    renderComponent({
      sourceEnvironmentContextId: 'unknown-env',
      targetEnvironmentContextId: 'target-env',
    });
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  test('handles empty source items', () => {
    renderComponent({ sourceItems: [] });
    expect(screen.getByText('Total items: 0')).toBeInTheDocument();
  });

  test('handles loading state', () => {
    renderComponent({ isLoading: true });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('handles transfer action', () => {
    const mockOnTransfer = vi.fn();
    renderComponent({ onTransfer: mockOnTransfer });

    const transferButton = screen.getByRole('button', { name: /transfer items/i });
    fireEvent.click(transferButton);

    expect(mockOnTransfer).toHaveBeenCalled();
  });

  test('displays correct environment names', () => {
    renderComponent({});
    
    // Use getAllByText since there are multiple elements with the same text
    const sourceEnvElements = screen.getAllByText('Source Environment');
    expect(sourceEnvElements).toHaveLength(1); // Only one heading
    
    const targetEnvElements = screen.getAllByText('Target Environment');
    expect(targetEnvElements).toHaveLength(1); // Only one heading
  });

  test('displays correct item count', () => {
    renderComponent({});
    expect(screen.getByText(/Total items: 2 \(plus child items\)/)).toBeInTheDocument();
  });
}); 