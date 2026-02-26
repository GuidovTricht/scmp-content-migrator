# Handoff Plan: internal-sc-marketplace-content-migration

## 1. Project Overview
- The app is designed for content migration within a Sitecore marketplace context.
- It provides a UI for selecting source and target environments, reviewing content, and managing the transfer process.

## 2. Project Structure
- The codebase follows a standard React + TypeScript structure.
- Main directories:
  - `src/components/`: UI components (wizard steps, selection screens, review, results, etc.)
  - `src/services/`: Business logic and API/service layer.
  - `src/types/`: TypeScript type definitions for strong typing.
  - `src/utils/`: Utility/helper functions.
  - `src/hooks/`: Custom React hooks for state and logic reuse.
  - `src/__tests__/`: Unit tests.

## 3. Core Components
- **Wizard Flow:** The migration process is implemented as a multi-step wizard (`ContentTransferWizard`), with each step as a separate component (e.g., `SourceSelection`, `TargetSelection`, `ReviewTransfer`, `TransferOptions`, `TransferResults`).
- **UI Elements:** Custom UI elements like `TreeView` for hierarchical content selection.

## 4. Service Layer
- All Sitecore and migration-related logic is abstracted in the `services/` directory.
  - `contentService.ts`: Handles content fetching and manipulation.
  - `contentTransferService.ts`: Manages the transfer process.
  - `sdkClientService.ts`: Handles SDK client interactions.

## 5. Type Safety
- The app uses TypeScript throughout, with types defined in `src/types/` (e.g., `content.ts`, `environment.ts`, `contentTransfer.ts`).
- This ensures robust type checking and easier onboarding for new developers.

## 6. Testing
- Tests are located in `src/__tests__/` and cover components, services, and hooks.
- Uses vitest for testing, with setup files for mocks and utilities.

## 7. Configuration & Tooling
- Uses Vite for fast development and build (`vite.config.ts`).
- `package.json` manages dependencies and scripts.

## 8. How to Run & Develop
- Standard npm scripts for development, testing, and building.
- Entry point: `src/main.tsx` and `src/App.tsx`.
- Read the `README.md` for setup instructions and environment requirements.

## 9. Key Considerations
- Pay attention to the flow of data between wizard steps and how state is managed (potentially via hooks or context).
- Review the service layer for integration points with Sitecore or other external systems.
- Ensure type definitions are up to date when adding new features. 