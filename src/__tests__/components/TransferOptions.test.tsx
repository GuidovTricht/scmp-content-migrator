import { screen, fireEvent } from '@testing-library/react';
import { render } from '../../test/test-utils';
import TransferOptions from '../../components/TransferOptions';
import type { ConflictResolutionStrategy } from '../../types/content';
import { describe, test, expect, vi } from 'vitest';

describe('TransferOptions Component', () => {
  const mockOptions = {
    conflictResolution: 'OverrideExistingItem' as ConflictResolutionStrategy,
  };

  const mockOnOptionsChange = vi.fn();

  test('renders with correct initial values', () => {
    render(
      <TransferOptions
        options={mockOptions}
        onOptionsChange={mockOnOptionsChange}
      />
    );

    expect(screen.getByText('Transfer Options')).toBeInTheDocument();
    expect(screen.getByText('Conflict Resolution')).toBeInTheDocument();
    expect(screen.getByText('Override Existing Item')).toBeInTheDocument();
  });

  test('handles conflict resolution change', () => {
    render(
      <TransferOptions
        options={mockOptions}
        onOptionsChange={mockOnOptionsChange}
      />
    );

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'KeepExistingItem' } });

    expect(mockOnOptionsChange).toHaveBeenCalledWith({
      conflictResolution: 'KeepExistingItem',
    });
  });

  test('displays correct description for each conflict resolution option', () => {
    const options = [
      { value: 'OverrideExistingItem', description: 'If an item with the same ID exists in the target environment, it will be overwritten.' },
      { value: 'KeepExistingItem', description: 'If an item with the same ID exists in the target environment, it will be kept unchanged.' },
      { value: 'OverrideExistingTree', description: 'The entire tree of items will be overwritten in the target environment.' },
    ];

    options.forEach(({ value, description }) => {
      const { rerender } = render(
        <TransferOptions
          options={{ conflictResolution: value as ConflictResolutionStrategy }}
          onOptionsChange={mockOnOptionsChange}
        />
      );

      expect(screen.getByText(description)).toBeInTheDocument();
      rerender(
        <TransferOptions
          options={{ conflictResolution: 'OverrideExistingItem' }}
          onOptionsChange={mockOnOptionsChange}
        />
      );
    });
  });

  test('renders all conflict resolution options in select', () => {
    render(
      <TransferOptions
        options={mockOptions}
        onOptionsChange={mockOnOptionsChange}
      />
    );

    const select = screen.getByRole('combobox');
    const options = select.querySelectorAll('option');
    expect(options).toHaveLength(3);
  });
}); 