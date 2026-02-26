"use client"

// Custom hook for managing the Sitecore client SDK

import { useState, useEffect, useRef } from "react"
import { ClientSDK } from "@sitecore-marketplace-sdk/client"
import { XMC } from "@sitecore-marketplace-sdk/xmc"

interface UseClientOptions {
  onInitialized?: (client: ClientSDK) => void
  onError?: (error: Error) => void
}

export function useClient(options?: UseClientOptions) {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const clientRef = useRef<ClientSDK | null>(null)

  useEffect(() => {

    const init = async () => {
      try {
        setIsLoading(true)
        const client = await ClientSDK.init({
          target: window.parent,
          // Extend Client SDK with the `xmc` package:
          modules: [XMC],
        })

        clientRef.current = client
        setIsInitialized(true)
        setError(null)

        if (options?.onInitialized) {
          options.onInitialized(client)
        }
      } catch (err) {
        console.error("Client initialization failed:", err)
        const errorMessage = "Failed to initialize the client. Please refresh the page and try again."
        setError(errorMessage)

        if (options?.onError && err instanceof Error) {
          options.onError(err)
        }
      } finally {
        setIsLoading(false)
      }
    }

    init()

    return () => {
      if (clientRef.current) {
        clientRef.current.destroy()
        clientRef.current = null
        setIsInitialized(false)
      }
    }
  }, [options]);

  return {
    client: clientRef.current,
    isInitialized,
    isLoading,
    error,
  }
}
