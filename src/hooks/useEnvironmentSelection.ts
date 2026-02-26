"use client"

// Custom hook for managing environment selection

import { useState, useEffect } from "react"
import type { ClientSDK } from "@sitecore-marketplace-sdk/client"
import type { SiteCollection } from "../types"
import { fetchSiteCollections } from "../services/contentService"

export function useEnvironmentSelection(client: ClientSDK | null) {
  const [environmentId, setEnvironmentId] = useState("")
  const [siteCollections, setSiteCollections] = useState<SiteCollection[]>([])
  const [siteCollectionId, setSiteCollectionId] = useState("")
  const [siteId, setSiteId] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch site collections when environment changes
  useEffect(() => {
    if (environmentId && client) {
      loadSiteCollections()
    } else {
      setSiteCollections([])
      setSiteCollectionId("")
      setSiteId("")
    }
  }, [environmentId, client])

  const loadSiteCollections = async () => {
    if (!client) return

    setIsLoading(true)
    setError(null)

    try {
      const collections = await fetchSiteCollections(client, environmentId)
      setSiteCollections(collections as SiteCollection[])
    } catch (err) {
      console.error(`Failed to fetch site collections:`, err)
      setError(`Failed to fetch site collections. Please try again.`)
      setSiteCollections([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleEnvironmentSelect = (id: string) => {
    setEnvironmentId(id)
    setSiteCollectionId("")
    setSiteId("")
  }

  const handleSiteCollectionSelect = (id: string) => {
    setSiteCollectionId(id)
    setSiteId("")
  }

  const handleSiteSelect = (id: string) => {
    setSiteId(id)
  }

  return {
    environmentId,
    siteCollections,
    siteCollectionId,
    siteId,
    isLoading,
    error,
    handleEnvironmentSelect,
    handleSiteCollectionSelect,
    handleSiteSelect,
    setSiteCollections,
    setError,
  }
}
