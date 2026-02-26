// Types related to environments and sites

export interface Environment {
    resourceId: string
    tenantId: string
    tenantName: string
    tenantDisplayName: string
    context: EnvironmentContext
  }

  export interface EnvironmentContext {
    live: string
    preview: string
  }
  
  export interface Site {
    id: string
    name: string
    description: string
  }
  
  export interface SiteCollection {
    id: string
    name: string
    description: string
    sites?: Site[]
  }
  