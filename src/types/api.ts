// Types related to API responses and requests

export interface GraphQLResponse<T> {
    data: {
      data: T
    }
  }
  
  export interface GraphQLError {
    message: string
    locations?: Array<{
      line: number
      column: number
    }>
    path?: string[]
  }
  
  export interface GraphQLErrorResponse {
    errors: GraphQLError[]
  }
  