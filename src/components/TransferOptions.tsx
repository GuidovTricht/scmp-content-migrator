"use client"

import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Heading,
  Text,
  Select,
  FormControl,
  FormLabel,
  useTheme,
} from "@chakra-ui/react"
import type { ConflictResolutionStrategy } from "../types"

interface TransferOptionsProps {
  options: {
    conflictResolution: ConflictResolutionStrategy
  }
  onOptionsChange: (options: any) => void
}

export default function TransferOptions({ options, onOptionsChange }: TransferOptionsProps) {
  const theme = useTheme()

  const handleOptionChange = (key: string, value: any) => {
    onOptionsChange({
      ...options,
      [key]: value,
    })
  }

  // Conflict resolution options with descriptions
  const conflictResolutionOptions = [
    {
      value: "OverrideExistingItem",
      label: "Override Existing Item",
      description: "If an item with the same ID exists in the target environment, it will be overwritten.",
    },
    {
      value: "KeepExistingItem",
      label: "Keep Existing Item",
      description: "If an item with the same ID exists in the target environment, it will be kept unchanged.",
    },
    // {
    //   value: "LatestWin",
    //   label: "Latest Win",
    //   description: "The most recently updated version of the item (source or target) will be kept.",
    // },
    {
      value: "OverrideExistingTree",
      label: "Override Existing Tree",
      description: "The entire tree of items will be overwritten in the target environment.",
    },
  ]

  // Find the current selected option to display its description
  const selectedOption = conflictResolutionOptions.find((option) => option.value === options.conflictResolution)

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Transfer Options</Heading>
      </CardHeader>
      <CardBody>
        <Box mb={6} borderColor={theme.colors.gray[200]}>
          <FormControl>
            <FormLabel fontWeight="medium">Conflict Resolution</FormLabel>
            <Select
              value={options.conflictResolution}
              onChange={(e) => handleOptionChange("conflictResolution", e.target.value as ConflictResolutionStrategy)}
              size="md"
              mb={2}
            >
              {conflictResolutionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            {selectedOption && (
              <Text fontSize="sm" color="gray.500" mt={1}>
                {selectedOption.description}
              </Text>
            )}
          </FormControl>
        </Box>
      </CardBody>
    </Card>
  )
}
