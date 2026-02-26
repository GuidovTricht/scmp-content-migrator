"use client"
import { Box, Card, CardBody, CardHeader, Heading, Text, Flex, Image, useTheme } from "@chakra-ui/react"
import type { Environment } from "../types"

interface EnvironmentSelectionProps {
  environments: Environment[]
  selectedEnvironmentContextId: string
  onEnvironmentSelect: (environmentId: string) => void
}

export default function EnvironmentSelection({
  environments,
  selectedEnvironmentContextId,
  onEnvironmentSelect,
}: EnvironmentSelectionProps) {
  const theme = useTheme()

  return (
    <Card variant="outline" p={4}>
      <CardHeader>
        <Heading size="md">Select Environment</Heading>
      </CardHeader>
      <CardBody>
        <Box maxW="container.md" mx="auto">
          <Box mb={6}>
            <Text fontWeight="bold" mb={2}>
              Available Environments
            </Text>
            <Box maxH="400px" overflowY="auto" borderRadius="md">
              {environments.map((env) => (
                <Box
                  key={env?.context?.preview}
                  p={4}
                  mb={3}
                  borderRadius="lg"
                  cursor="pointer"
                  bg={selectedEnvironmentContextId === env?.context?.preview ? "purple.50" : "white"}
                  borderWidth="1px"
                  borderColor={selectedEnvironmentContextId === env?.context?.preview ? "purple.300" : theme.colors.gray[200]}
                  onClick={() => onEnvironmentSelect(env?.context?.preview)}
                  transition="all 0.2s"
                  _hover={{
                    borderColor: "purple.300",
                    boxShadow: "sm",
                  }}
                >
                  <Flex alignItems="center">
                    <Image
                      src="https://delivery-sitecore.sitecorecontenthub.cloud/api/public/content/mark-xm_cloud"
                      alt="XM Cloud"
                      boxSize="24px"
                      mr={3}
                    />
                    <Box>
                      <Text fontWeight="bold">{env.tenantDisplayName}</Text>
                      <Text fontSize="sm" color={theme.colors.gray[600]}>
                        {`Environment ID: ${env.tenantId}`}
                      </Text>
                      <Text fontSize="xs" color={theme.colors.gray[500]} mt={1}>
                        { `Type: ${env.resourceId}` } 
                      </Text>
                    </Box>
                  </Flex>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </CardBody>
    </Card>
  )
}
