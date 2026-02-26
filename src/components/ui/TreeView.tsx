"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Box, Checkbox, Flex, Icon, Text, useTheme } from "@chakra-ui/react"
import { mdiChevronRight, mdiChevronDown, mdiFile, mdiFolder, mdiFolderOpen } from "@mdi/js"
import type { ContentItem } from "../../types"

interface TreeViewProps {
  items: ContentItem[]
  selectedItems: ContentItem[]
  onItemSelect: (item: ContentItem, isSelected: boolean, includeChildren?: boolean) => void
  onLoadChildren?: (item: ContentItem) => Promise<ContentItem[]>
}

export default function TreeView({ items, selectedItems, onItemSelect, onLoadChildren }: TreeViewProps) {
  return (
    <Box>
      {items.map((item) => (
        <TreeViewItem
          key={item.id}
          item={item}
          selectedItems={selectedItems}
          onItemSelect={onItemSelect}
          onLoadChildren={onLoadChildren}
          level={0}
          autoExpand={true} // Auto-expand first level
        />
      ))}
    </Box>
  )
}

interface TreeViewItemProps {
  item: ContentItem
  selectedItems: ContentItem[]
  onItemSelect: (item: ContentItem, isSelected: boolean, includeChildren?: boolean) => void
  onLoadChildren?: (item: ContentItem) => Promise<ContentItem[]>
  level: number
  autoExpand?: boolean
}

function TreeViewItem({
  item,
  selectedItems,
  onItemSelect,
  onLoadChildren,
  level,
  autoExpand = false,
}: TreeViewItemProps) {
  const theme = useTheme()
  const [isExpanded, setIsExpanded] = useState(autoExpand)
  const [isLoading, setIsLoading] = useState(false)
  const [childItems, setChildItems] = useState<ContentItem[]>(item.children || [])

  const isSelected = selectedItems.some((i) => i.id === item.id)

  // Find the item in selectedItems to get its includeChildren value
  const selectedItem = selectedItems.find((i) => i.id === item.id)

  // Find if the item under any item with includeChildren enabled
  const isParentSelectedAllChildren = selectedItems.some((i) => item.itemPath?.startsWith(`${i.itemPath}/`) && i.includeChildren)

  // Derive includeChildren directly from selectedItem
  const includeChildren = selectedItem?.includeChildren ?? false;

  // Effect to auto-expand and load children if needed
  useEffect(() => {
    if (autoExpand && item.hasChildren && childItems.length === 0 && onLoadChildren) {
      loadChildren()
    }
  }, [autoExpand, item.hasChildren, childItems.length])

  const loadChildren = async () => {
    if (item.hasChildren && onLoadChildren) {
      setIsLoading(true)
      try {
        const children = await onLoadChildren(item)
        // Only update if different
        if (children.length !== childItems.length || !children.every((c, i) => c.id === childItems[i]?.id)) {
          setChildItems(children)
        }
        setIsExpanded(() => true)
      } catch (error) {
        console.error("Failed to load children:", error)
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleToggleExpand = async () => {
    if (!isExpanded && item.hasChildren && childItems.length === 0 && onLoadChildren) {
      await loadChildren()
    } else {
      setIsExpanded(prev => !prev)
    }
  }

  const handleItemSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked
    onItemSelect(item, isChecked)
  }

  const handleChildrenSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    // Update the item with the includeChildren flag
    const updatedItem = { ...item, includeChildren: isChecked };
    onItemSelect(updatedItem, isSelected, isChecked);
  };

  return (
    <Box>
      <Flex
        alignItems="center"
        py={1}
        px={2}
        _hover={{ bg: theme.colors.gray[100] }}
        borderRadius="md"
        cursor="pointer"
        ml={`${level * 20}px`}
      >
        {item.hasChildren ? (
          <Box onClick={handleToggleExpand} mr={1}>
            <Icon viewBox="0 0 24 24" w={5} h={5} color={theme.colors.gray[600]}>
              <path fill="currentColor" d={isExpanded ? mdiChevronDown : mdiChevronRight} />
            </Icon>
          </Box>
        ) : (
          <Box w={5} mr={1} />
        )}

        <Icon
          viewBox="0 0 24 24"
          w={5}
          h={5}
          mr={2}
          color={theme.colors.gray[600]}
          onClick={() => onItemSelect(item, !isSelected)}
        >
          <path fill="currentColor" d={item.hasChildren ? (isExpanded ? mdiFolderOpen : mdiFolder) : mdiFile} />
        </Icon>

        <Checkbox isChecked={isSelected || isParentSelectedAllChildren} isDisabled={isParentSelectedAllChildren} onChange={handleItemSelect} mr={2} />

        <Text onClick={() => onItemSelect(item, !isSelected)}>{item.name}</Text>

        {item.hasChildren && isSelected && (
          <Flex alignItems="center" ml="auto">
            <Text fontSize="sm" color={theme.colors.gray[600]} mr={2}>
              Include children
            </Text>
            <Checkbox isChecked={includeChildren} onChange={handleChildrenSelect} colorScheme="blue" />
          </Flex>
        )}
      </Flex>

      {isExpanded && childItems.length > 0 && (
        <Box>
          {childItems.map((childItem) => (
            <TreeViewItem
              key={childItem.id}
              item={childItem}
              selectedItems={selectedItems}
              onItemSelect={onItemSelect}
              onLoadChildren={onLoadChildren}
              level={level + 1}
            />
          ))}
        </Box>
      )}

      {isLoading && (
        <Box ml={`${level * 20 + 30}px`} py={1}>
          <Text fontSize="sm" color={theme.colors.gray[500]}>
            Loading...
          </Text>
        </Box>
      )}
    </Box>
  )
}
