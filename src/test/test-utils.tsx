import { ReactNode } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { ChakraProvider, theme as chakraTheme } from '@chakra-ui/react';

const AllTheProviders = ({ children }: { children: ReactNode }) => {
  return (
    <ChakraProvider theme={chakraTheme}>
      {children}
    </ChakraProvider>
  );
};

const customRender = (ui: React.ReactElement, options: Omit<RenderOptions, 'wrapper'> = {}) =>
  render(ui, { wrapper: AllTheProviders, ...options });

// Re-export everything
export * from '@testing-library/react';

// Override render method
export { customRender as render }; 