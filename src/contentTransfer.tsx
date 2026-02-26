"use client";

import { useState, useEffect, useRef } from "react";
import { ClientSDK } from "@sitecore-marketplace-sdk/client";
import { XMC } from "@sitecore-marketplace-sdk/xmc";
import type { Environment } from "./types";
import { fetchContentTree } from "./services/contentService";

import {
  Box,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Heading,
  Text,
  Container,
  Flex,
  Button,
  useToast,
  useTheme,
  Alert,
  AlertIcon,
  AlertTitle,
  Icon,
  AlertDescription,
} from "@chakra-ui/react";
import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";

// Components
import EnvironmentSelection from "./components/EnvironmentSelection";
import SourceSelection from "./components/SourceSelection";
import TargetSelection from "./components/TargetSelection";
import TransferOptions from "./components/TransferOptions";
import ReviewTransfer from "./components/ReviewTransfer";
import TransferResults from "./components/TransferResults";

// Services
import {
  fetchEnvironments,
  fetchItemChildren,
} from "./services/contentService";
import { processContentTransfer } from "./services/contentTransferService";

// Types
import type { ContentItem } from "./types";
import type {
  ContentTransferRequest,
  ContentTransferOptions as TransferOptionsType,
  ContentTransferResult,
} from "./types/contentTransfer";

// Helper to show a toast with given parameters
function showToast(toast: ReturnType<typeof useToast>, title: string, description: string, status: "success" | "warning" | "error") {
  toast({
    title,
    description,
    status,
    duration: 5000,
    isClosable: true,
  });
}

export default function ContentTransferWizard() {
  const theme = useTheme();
  const toast = useToast();
  const clientRef = useRef<ClientSDK | null>(null);

  // State for SDK initialization
  const [isClientInitialized, setIsClientInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  // State for wizard steps
  const [tabIndex, setTabIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [environments, setEnvironments] = useState<Environment[]>([]);

  // Source selection state
  const [sourceEnvironmentContextId, setSourceEnvironmentContextId] =
    useState("");
  const [sourceItems, setSourceItems] = useState<ContentItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<ContentItem[]>([]);

  // Target selection state
  const [targetEnvironmentContextId, setTargetEnvironmentContextId] =
    useState("");

  // Transfer options
  const [transferOptions, setTransferOptions] = useState<TransferOptionsType>({
    conflictResolution: "OverrideExistingItem"
  });

  // Transfer results
  const [transferResults, setTransferResults] =
    useState<ContentTransferResult | null>(null);

  // Initialize the SDK
  useEffect(() => {

    const init = async () => {
      try {
        setIsLoading(true);
        const client = await ClientSDK.init({
          target: window.parent,
          modules: [XMC],
        });
        clientRef.current = client;
        setIsClientInitialized(true);
        setInitError(null);
        setIsLoading(false);
      } catch (error) {
        console.error("Client initialization failed:", error);
        setInitError(
          "Failed to initialize the client. Please refresh the page and try again."
        );
        setIsLoading(false);
      }
    };
    init();

    return () => {
      if (clientRef.current) {
        clientRef.current.destroy();
        clientRef.current = null;
        setIsClientInitialized(false);
      }
    };
  }, []);

  // Fetch data
  useEffect(() => {
    const fetchEnvironmentsData = async () => {
      if (!isClientInitialized) return;

      try {
        const environments = await fetchEnvironments(clientRef.current!);
        setEnvironments(environments as Environment[]);
        setSourceEnvironmentContextId(environments[0]?.context?.preview || "");
      } catch (error) {
        console.error("Failed to fetch environments:", error);
      }
    };

    const fetchContentItemsData = async (
      sourceEnvironmentContextId: string
    ) => {
      if (!sourceEnvironmentContextId) {
        setSourceItems([]);
        setSelectedItems([]);
        return;
      }

      try {
        setIsLoading(true);
        const items = await fetchContentTree(
          clientRef.current!,
          "{11111111-1111-1111-1111-111111111111}",
          sourceEnvironmentContextId
        );
        setSourceItems(items);
      } catch (error) {
        console.error("Failed to fetch content items:", error);
        toast({
          title: "Error loading content",
          description: "Failed to load content items. Please try again.",
          status: "error",
          duration: 5000,
          isClosable: true,
        });
      } finally {
        setIsLoading(false);
      }
    };

    const handleDependencies = async () => {
      if (isClientInitialized && !environments.length) {
        await fetchEnvironmentsData();
      }

      if (sourceEnvironmentContextId) {
        await fetchContentItemsData(sourceEnvironmentContextId);
      }
    };
    handleDependencies();
  }, [sourceEnvironmentContextId, isClientInitialized, toast, environments]);

  // Load children for a specific node when expanded
  const loadChildrenItems = async (
    item: ContentItem
  ): Promise<ContentItem[]> => {
    try {
      const children = await fetchItemChildren(
        clientRef.current!,
        item.id,
        sourceEnvironmentContextId
      );
      return children;
    } catch (error) {
      console.error("Failed to fetch child items:", error);
      toast({
        title: "Error loading content",
        description: "Failed to load child items. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return [];
    }
  };

  // Handle source environment selection
  const handleSourceEnvironmentSelect = (environmentContextId: string) => {
    console.log("Selected source environment:", environmentContextId);
    setSourceEnvironmentContextId(environmentContextId);
    setSelectedItems([]);
  };

  // Handle target environment selection
  const handleTargetEnvironmentSelect = (environmentContextId: string) => {
    setTargetEnvironmentContextId(environmentContextId);
  };

  // Prepare content transfer request
  const prepareContentTransferRequest = (): ContentTransferRequest => {
    return {
      description: `Transfer from ${environments.find((env) => env.resourceId === sourceEnvironmentContextId)?.resourceId} to ${
        environments.find(
          (env) => env.resourceId === targetEnvironmentContextId
        )?.resourceId
      }`,
      source: {
        environmentId: sourceEnvironmentContextId,
        items: selectedItems,
      },
      target: {
        environmentId: targetEnvironmentContextId,
      },
      options: transferOptions,
    };
  };

  // Handle transfer
  const handleTransfer = async () => {
    setIsLoading(true);

    try {
      // Prepare the content transfer request
      const transferRequest = prepareContentTransferRequest();
      const transferResult = await processContentTransfer(
        clientRef.current!,
        transferRequest,
        setTransferResults
      );
      if (transferResult.ProcessedCount + transferResult.SkippedCount > 0 && transferResult.FailedCount === 0) {
        showToast(toast, "Transfer completed", `Successfully processed ${transferResult.ProcessedCount} item(s).`, "success");
      } else if (transferResult.ProcessedCount + transferResult.SkippedCount > 0 && transferResult.FailedCount > 0) {
        showToast(toast, "Transfer partially completed", `Some items failed to transfer.`, "warning");
      } else {
        showToast(toast, "Transfer failed", transferResult.Error || "Unable to transfer any items.", "error");
      }

      setTabIndex(3); // Move to results tab
    } catch (error) {
      console.error("Failed to transfer content:", error);
      setTransferResults({
        id: "error",
        State: "Failed",
        StartTime: new Date().toISOString(),
        TotalCount: 0,
        ProcessedCount: 0,
        SkippedCount: 0,
        FailedCount: 0,
        Items: [],
        Error:
          error instanceof Error
            ? error.message
            : "Failed to transfer content. Please try again.",
      });

      showToast(toast, "Transfer failed", "An error occurred while transferring content. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset the wizard
  const handleReset = () => {
    setTabIndex(0);
    setSourceEnvironmentContextId("");
    setSourceItems([]);
    setSelectedItems([]);
    setTargetEnvironmentContextId("");
    setTransferOptions({
      conflictResolution: "OverrideExistingItem"
    });
    setTransferResults(null);
  };

  // Handle tab change
  const handleTabChange = (index: number) => {
    setTabIndex(index);
  };

  // Check if we can proceed to the next step
  const canProceedToItemSelection = !!sourceEnvironmentContextId;
  const canProceedToTargetSelection = selectedItems.length > 0;
  const canProceedToReview = !!targetEnvironmentContextId;

  // Handle next button click
  const handleNext = () => {
    if (tabIndex < 3) {
      // Removed site selection..
      setTabIndex(tabIndex + 1);
    }
  };

  // Handle back button click
  const handleBack = () => {
    if (tabIndex > 0) {
      setTabIndex(tabIndex - 1);
    }
  };

  // If there's an initialization error, show it
  if (initError) {
    return (
      <Container maxW="container.xl" py={8}>
        <Alert status="error" variant="solid">
          <AlertIcon />
          <AlertTitle mr={2}>Initialization Error</AlertTitle>
          <AlertDescription>{initError}</AlertDescription>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxW="container.xl" py={8}>
      <Box mb={8} textAlign="center">
        <Heading as="h1" size="xl" mb={2}>
          Content Transfer
        </Heading>
        <Text color={theme.colors.gray[600]}>
          Transfer content items between environments and sites
        </Text>
      </Box>

      <Tabs index={tabIndex} onChange={handleTabChange} isLazy>
        <TabList>
          <Tab isDisabled={(tabIndex > 0 && !sourceEnvironmentContextId) || !!transferResults}>
            Source Environment
          </Tab>
          <Tab isDisabled={!canProceedToItemSelection || !!transferResults}>Source Items</Tab>
          <Tab isDisabled={!canProceedToTargetSelection || !!transferResults}>Target Selection</Tab>
          <Tab isDisabled={!canProceedToReview && !transferResults}>
            Review & Transfer
          </Tab>
        </TabList>

        <TabPanels>
          {/* Source Environment Selection */}
          <TabPanel>
            <EnvironmentSelection
              environments={environments}
              selectedEnvironmentContextId={sourceEnvironmentContextId}
              onEnvironmentSelect={handleSourceEnvironmentSelect}
            />
          </TabPanel>

          {/* Source Items Selection */}
          <TabPanel>
            <SourceSelection
              sourceItems={sourceItems}
              selectedItems={selectedItems}
              onItemsSelect={setSelectedItems}
              isLoading={isLoading}
              error={null}
              onLoadChildren={loadChildrenItems}
            />
          </TabPanel>

          {/* Target Selection */}
          <TabPanel>
            <Box mb={6}>
              <TargetSelection
                environments={environments}
                selectedEnvironmentContextId={targetEnvironmentContextId}
                onEnvironmentSelect={handleTargetEnvironmentSelect}
                isLoading={isLoading}
                sourceEnvironmentId={sourceEnvironmentContextId}
              />
            </Box>
            <TransferOptions
              options={transferOptions}
              onOptionsChange={setTransferOptions}
            />
          </TabPanel>

          {/* Review & Transfer */}
          <TabPanel>
            {transferResults ? (
              <TransferResults
                results={transferResults}
                onReset={handleReset}
                onRetry={handleTransfer}
              />
            ) : (
              <ReviewTransfer
                sourceItems={selectedItems}
                environments={environments}
                sourceEnvironmentContextId={sourceEnvironmentContextId}
                targetEnvironmentContextId={targetEnvironmentContextId}
                options={transferOptions}
                onTransfer={handleTransfer}
                isLoading={isLoading}
              />
            )}
          </TabPanel>
        </TabPanels>
      </Tabs>

      {/* Navigation buttons */}
      {!transferResults && (
        <Flex justifyContent="space-between" mt={6}>
          <Button
            leftIcon={
              <Icon viewBox="0 0 24 24" w={5} h={5}>
                <path fill="currentColor" d={mdiChevronLeft} />
              </Icon>
            }
            onClick={handleBack}
            isDisabled={tabIndex === 0}
            variant="outline"
          >
            Back
          </Button>

          {tabIndex !== 3 && (
            <Button
              rightIcon={
                <Icon viewBox="0 0 24 24" w={5} h={5}>
                  <path fill="currentColor" d={mdiChevronRight} />
                </Icon>
              }
              onClick={handleNext}
              colorScheme="purple"
              isDisabled={
                (tabIndex === 0 && !sourceEnvironmentContextId) ||
                (tabIndex === 1 && selectedItems.length === 0) ||
                (tabIndex === 2 && !targetEnvironmentContextId)
              }
            >
              Next
            </Button>
          )}
        </Flex>
      )}
    </Container>
  );
}
