import { screen, fireEvent } from '@testing-library/react';
import SourceSelection from '../../components/SourceSelection';
import type { ContentItem } from '../../types/content';
import { render } from '../../test/test-utils';
import { vi, test, expect, describe } from 'vitest';

describe('SourceSelection Component', () => {
  const mockSourceItems: ContentItem[] = [
    {
      id: 'item1',
      name: 'Item 1',
      templateId: 'template1',
      templateName: 'Template 1',
      hasChildren: true,
      itemPath: '/item1',
    },
    {
      id: 'item2',
      name: 'Item 2',
      templateId: 'template2',
      templateName: 'Template 2',
      hasChildren: false,
      itemPath: '/item2',
    },
  ];

  const mockOnItemsSelect = vi.fn();

  test('renders source items correctly', () => {
    render(
      <SourceSelection
        sourceItems={mockSourceItems}
        selectedItems={[]}
        onItemsSelect={mockOnItemsSelect}
        isLoading={false}
        error={null}
      />
    );

    expect(screen.getByText('Item 1')).toBeInTheDocument();
    expect(screen.getByText('Item 2')).toBeInTheDocument();
  });

  test('handles item selection', () => {
    render(
      <SourceSelection
        sourceItems={mockSourceItems}
        selectedItems={[]}
        onItemsSelect={mockOnItemsSelect}
        isLoading={false}
        error={null}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    const firstCheckbox = checkboxes[0];
    fireEvent.click(firstCheckbox);

    expect(mockOnItemsSelect).toHaveBeenCalledWith([mockSourceItems[0]]);
  });

  test('handles item deselection', () => {
    render(
      <SourceSelection
        sourceItems={mockSourceItems}
        selectedItems={[mockSourceItems[0]]}
        onItemsSelect={mockOnItemsSelect}
        isLoading={false}
        error={null}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox');
    const checkedCheckbox = checkboxes.find(checkbox => checkbox.getAttribute('aria-checked') === 'true');
    fireEvent.click(checkedCheckbox!);

    expect(mockOnItemsSelect).toHaveBeenCalledWith([]);
  });

  test('shows loading state', () => {
    render(
      <SourceSelection
        sourceItems={mockSourceItems}
        selectedItems={[]}
        onItemsSelect={mockOnItemsSelect}
        isLoading={true}
        error={null}
      />
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('shows error state', () => {
    const errorMessage = 'Failed to load items';
    render(
      <SourceSelection
        sourceItems={mockSourceItems}
        selectedItems={[]}
        onItemsSelect={mockOnItemsSelect}
        isLoading={false}
        error={errorMessage}
      />
    );

    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });
}); 