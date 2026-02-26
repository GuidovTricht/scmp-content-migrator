"use client";

import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Heading,
  Text,
  Flex,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Button,
  Progress,
  Stat,
  StatLabel,
  StatNumber,
  StatGroup,
} from "@chakra-ui/react";
import { RepeatIcon, SmallAddIcon, WarningTwoIcon } from "@chakra-ui/icons";
import { type ContentTransferResult } from "../types/contentTransfer";
import { evaluateTransferState } from '../services/contentTransferService';

interface TransferResultsProps {
  results: ContentTransferResult;
  onReset: () => void;
  onRetry: () => void;
}

// Format date for display (extracted outside component)
function formatDate(dateString?: string) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleString();
}

export default function TransferResults({
  results,
  onReset,
  onRetry,
}: TransferResultsProps) {
  const transferState = evaluateTransferState(results);

  const errorMessage =
    transferState === "Failed"
      ? "Unable to transfer any items."
      : results.Error || "An unknown error occurred during the transfer.";

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Transfer Results</Heading>
      </CardHeader>
      <CardBody>
        {transferState === "Failed" ? (
          <Alert status="error" mb={6} borderRadius="md" variant="subtle">
            <AlertIcon as={WarningTwoIcon} />
            <Box>
              <AlertTitle>Transfer failed</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Box>
          </Alert>
        ) : (
          <>
            {transferState === "Completed" && (
              <Alert status="success" mb={6} borderRadius="md" variant="subtle">
                <AlertIcon />
                <AlertTitle>Transfer completed successfully</AlertTitle>
              </Alert>
            )}
            {transferState === "PartialSuccess" && (
              <Alert status="warning" mb={6} borderRadius="md" variant="subtle">
                <AlertIcon as={WarningTwoIcon} />
                <Box>
                  <AlertTitle>Transfer partially completed</AlertTitle>
                  <AlertDescription>
                    Some items failed to transfer.
                  </AlertDescription>
                </Box>
              </Alert>
            )}

            <Box mb={6}>
              <Flex justify="space-between" mb={2}>
                <Text fontWeight="medium">{results.Message}</Text>
                <Text>{results.PercentageComplete}%</Text>
              </Flex>
              <Progress
                value={results.PercentageComplete}
                colorScheme={
                  transferState === "Completed" || results.ProcessedCount < 100
                    ? "green"
                    : "yellow"
                }
                borderRadius="full"
                size="md"
                mb={4}
              />

              <Flex width="100%" mb={2}>
                <Text fontWeight="medium" flex="1">
                  Start Time:
                </Text>
                <Text>{formatDate(results.StartTime)}</Text>
              </Flex>

              <Flex width="100%" mb={"auto"}>
                <Text fontWeight="medium" flex="1">
                  End Time:
                </Text>
                <Text>{formatDate(results.EndTime)}</Text>
              </Flex>
            </Box>

            <StatGroup mb={6}>
              <Stat>
                <StatLabel>Total Items</StatLabel>
                <StatNumber>{results.TotalCount}</StatNumber>
              </Stat>

              <Stat>
                <StatLabel>Processed</StatLabel>
                <StatNumber color="green.500">
                  {results.ProcessedCount}
                </StatNumber>
              </Stat>

              <Stat>
                <StatLabel>Skipped</StatLabel>
                <StatNumber color="yellow.500">
                  {results.SkippedCount}
                </StatNumber>
              </Stat>

              <Stat>
                <StatLabel>Failed</StatLabel>
                <StatNumber color="red.500">{results.FailedCount}</StatNumber>
              </Stat>
            </StatGroup>
          </>
        )}

        <Flex justifyContent="space-between" mt={6}>
          {(transferState !== "InProgress") && (
            <Button
              variant="outline"
              onClick={onReset}
              size="md"
              leftIcon={<SmallAddIcon />}
            >
              Start New Transfer
            </Button>
          )}
          {(transferState === "PartialSuccess" || transferState === "Failed") && (
            <Button
              variant="outline"
              onClick={onRetry}
              size="md"
              leftIcon={<RepeatIcon />}
            >
              Retry Transfer
            </Button>
          )}
        </Flex>
      </CardBody>
    </Card>
  );
}