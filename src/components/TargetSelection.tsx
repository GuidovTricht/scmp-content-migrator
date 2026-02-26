"use client";

import type React from "react";
import {
  Box,
  Card,
  CardBody,
  CardHeader,
  Heading,
  Text,
  Select,
  Flex,
  Spinner,
} from "@chakra-ui/react";
import { Environment } from "@/types";

interface TargetSelectionProps {
  environments: Environment[];
  selectedEnvironmentContextId: string;
  onEnvironmentSelect: (environmentId: string) => void;
  isLoading: boolean;
  sourceEnvironmentId: string;
}

export default function TargetSelection({
  environments,
  selectedEnvironmentContextId,
  onEnvironmentSelect,
  isLoading,
  sourceEnvironmentId,
}: TargetSelectionProps) {

  // Filter out the source environment
  const filteredEnvironments = environments.filter(
    (env) => env?.context?.preview !== sourceEnvironmentId
  );

  const handleEnvironmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onEnvironmentSelect(value);
  };

  if (isLoading) {
    return (
      <Card variant="outline" p={4}>
        <CardHeader>
          <Heading size="md">Select Target Environment</Heading>
        </CardHeader>
        <CardBody>
          <Flex justifyContent="center" p={6}>
            <Spinner size="lg" />
          </Flex>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Select Target Environment</Heading>
      </CardHeader>
      <CardBody>
        <Box mb={6}>
          <Text fontWeight="bold" mb={2}>
            Target Environment
          </Text>
          <Select
            placeholder="Select target environment"
            value={selectedEnvironmentContextId}
            onChange={handleEnvironmentChange}
            mb={4}
            size="md"
          >
            {filteredEnvironments.map((env) => (
              <option key={env?.context?.preview} value={env?.context?.preview}>
                {env.tenantDisplayName}
              </option>
            ))}
          </Select>
        </Box>
      </CardBody>
    </Card>
  );
}