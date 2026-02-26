import { render, screen } from '@testing-library/react';
import App from '../App';
import { vi, test, expect, describe } from 'vitest';
import { ReactElement } from 'react';

// Mock the content transfer wizard component
vi.mock('../contentTransfer', () => ({
  default: (): ReactElement => <div data-testid="wizard">Content Transfer Wizard</div>
}));

describe('App Component', () => {
  const renderApp = (): void => {
    render(
      <App />
    );
  };

  test('renders content transfer wizard on root path', () => {
    window.history.pushState({}, '', '/');
    renderApp();
    expect(screen.getByTestId('wizard')).toBeInTheDocument();
  });
}); 