"use client"

import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Heading,
  Text,
  Flex,
  Spinner,
  Badge,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useTheme,
} from "@chakra-ui/react"
import TreeView from "./ui/TreeView"
import type { ContentItem } from "../types"

interface SourceSelectionProps {
  sourceItems: ContentItem[]
  selectedItems: ContentItem[]
  onItemsSelect: (items: ContentItem[]) => void
  isLoading: boolean
  error: string | null
  onLoadChildren?: (item: ContentItem) => Promise<ContentItem[]>
}

export default function SourceSelection({
  sourceItems,
  selectedItems,
  onItemsSelect,
  isLoading,
  error,
  onLoadChildren,
}: SourceSelectionProps) {
  const theme = useTheme()

  const handleItemSelect = (item: ContentItem, isSelected: boolean, includeChildren?: boolean) => {
    if (isSelected) {
      // If the item is being selected, add it to the selected items
      // If includeChildren is provided, update the item with this flag
      const updatedItem = includeChildren !== undefined ? { ...item, includeChildren } : { ...item }

      // If we're updating an existing item, replace it
      if (selectedItems.some((i) => i.id === item.id)) {
        // First update the matching item
        const updatedItems = selectedItems.map((i) => i.id === item.id ? updatedItem : i);
        
        // Then filter out any items whose paths are children of the current item
        const filteredItems = updatedItems.filter(i => 
          !(i.itemPath && i.itemPath.startsWith(`${item.itemPath}/`))
        );
        
        onItemsSelect(filteredItems);
      } else {
        // Otherwise add the new item
        onItemsSelect([...selectedItems, updatedItem])
      }
    } else {
      // If the item is being deselected, remove it from the selected items
      onItemsSelect(selectedItems.filter((i) => i.id !== item.id))
    }
  }

  if (error) {
    return (
      <Card variant="outline" p={4}>
        <CardHeader>
          <Heading size="md">Select Source Items</Heading>
        </CardHeader>
        <CardBody>
          <Alert status="error" borderRadius="md">
            <AlertIcon />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardBody>
      </Card>
    )
  }

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Select Source Items</Heading>
      </CardHeader>
      <CardBody>
        {isLoading ? (
          <Flex justifyContent="center" p={6}>
            <Spinner size="lg" />
          </Flex>
        ) : (
          <Box>
            <Text fontWeight="bold" mb={2}>
              Select Items to Transfer
            </Text>
            <Box
              maxH="400px"
              overflowY="auto"
              border="1px solid"
              borderColor={theme.colors.gray[200]}
              borderRadius="md"
              p={4}
            >
              {sourceItems.length > 0 ? (
                <TreeView
                  items={sourceItems}
                  selectedItems={selectedItems}
                  onItemSelect={handleItemSelect}
                  onLoadChildren={onLoadChildren}
                />
              ) : (
                <Text textAlign="center" color={theme.colors.gray[500]}>
                  No content items found for this site.
                </Text>
              )}
            </Box>

            <Flex mt={2} alignItems="center">
              <Text fontSize="sm" color={theme.colors.gray[600]}>
                Selected items:
              </Text>
              <Badge ml={2} variant="solid" colorScheme="blue">
                {selectedItems.length}
              </Badge>
            </Flex>
          </Box>
        )}
      </CardBody>
    </Card>
  )
}
