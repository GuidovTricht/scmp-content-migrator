"use client"

import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Heading,
  Text,
  List,
  ListItem,
  Badge,
  Flex,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useTheme,
  Button,
} from "@chakra-ui/react"
import { WarningTwoIcon } from "@chakra-ui/icons"
import type { ConflictResolutionStrategy } from "../types"
import { Environment } from "@/types";

interface ReviewTransferProps {
  sourceItems: any[]
  environments: Environment[]
  sourceEnvironmentContextId: string
  targetEnvironmentContextId: string
  options: {
    conflictResolution: ConflictResolutionStrategy
  }
  onTransfer: () => void
  isLoading: boolean
}

const getConflictResolutionDescription = (strategy: ConflictResolutionStrategy): string => {
  switch (strategy) {
    case "OverrideExistingItem":
      return "Override existing items in target environment"
    case "KeepExistingItem":
      return "Keep existing items in target environment"
    case "LatestWin":
      return "Use the most recently updated version (source or target)"
    case "OverrideExistingTree":
      return "Override entire tree of items in target environment"
    default:
      return strategy
  }
}

export default function ReviewTransfer({
  sourceItems,
  environments,
  sourceEnvironmentContextId,
  targetEnvironmentContextId,
  options,
  onTransfer,
  isLoading,
}: ReviewTransferProps) {
  const theme = useTheme()

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Review Transfer</Heading>
      </CardHeader>
      <CardBody>
        <Alert status="warning" mb={6} borderRadius="md" variant="subtle">
          <AlertIcon as={WarningTwoIcon} />
          <Box>
            <AlertTitle>Please review your transfer details before proceeding</AlertTitle>
            <AlertDescription>This action will transfer content items between environments.</AlertDescription>
          </Box>
        </Alert>

        <Box mb={6}>
          <Heading size="sm" mb={2}>
            Source Environment
          </Heading>
          <Text>{environments.find(env => env.context.preview === sourceEnvironmentContextId)?.tenantDisplayName ?? "Unknown"}</Text>
        </Box>

        <Box mb={6}>
          <Heading size="sm" mb={2}>
            Source Items
          </Heading>
          <List spacing={2}>
            {sourceItems.map((item) => (
              <ListItem key={item.id}>
                <Flex alignItems="center">
                  <Text>{item.name}</Text>
                  <Badge ml={2} variant="outline" colorScheme="gray">
                    {item.template || "Item"}
                  </Badge>
                  {item.hasChildren && item.includeChildren && (
                    <Badge ml={2} variant="solid" colorScheme="blue">
                      With children
                    </Badge>
                  )}
                </Flex>
              </ListItem>
            ))}
          </List>
          <Text mt={2} fontSize="sm" color={theme.colors.gray[600]}>
            Total items: {sourceItems.length}
            {sourceItems.some(item => item.includeChildren) && " (plus child items)"}
          </Text>
        </Box>

        <Box mb={6}>
          <Heading size="sm" mb={2}>
            Target Environment
          </Heading>
          <Text>{environments.find(env => env.context.preview === targetEnvironmentContextId)?.tenantDisplayName ?? "Unknown"}</Text>
        </Box>

        <Box mb={6}>
          <Heading size="sm" mb={2}>
            Options
          </Heading>
          <List spacing={2}>
            <ListItem>
              <Text>Conflict resolution: {getConflictResolutionDescription(options.conflictResolution)}</Text>
            </ListItem>
            {/* <ListItem>
              <Text>Include child items: {options.includeChildren ? "Yes" : "No"}</Text>
            </ListItem> */}
          </List>
        </Box>

        <Flex justifyContent="flex-end" mt={6}>
          <Button
            colorScheme="blue"
            onClick={onTransfer}
            isDisabled={isLoading}
            isLoading={isLoading}
            loadingText="Transferring..."
            size="md"
          >
            Transfer Items
          </Button>
        </Flex>
      </CardBody>
    </Card>
  )
}
