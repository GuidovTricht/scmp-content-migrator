/**
 * Parses a Content-Disposition header string into its component parameters
 * for use in React applications
 * 
 * @param {string} headerValue - The Content-Disposition header string
 * @returns {Record<string, string | number | boolean>} An object containing the parsed parameters
 */
export const parseContentDisposition = (headerValue: string): Record<string, string | number | boolean> => {
  if (!headerValue) {
    return {};
  }
  
  const result: Record<string, string | number | boolean> = {};
  
  // Split the header value by semicolons
  const parts = headerValue.split(';').map(part => part.trim());
  
  // The first part is the disposition type (e.g., "form-data")
  if (parts.length > 0) {
    result["type"] = parts[0];
  }
  
  // Parse the remaining parameters
  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    
    // Look for parameter=value format
    const match = part.match(/([^=]+)=(.+)/);
    if (match) {
      const key = match[1].trim();
      let value = match[2].trim();
      
      // If the value is quoted, remove the quotes
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      }
      
      // Convert values to appropriate types when possible
      if (value === 'true') {
        result[key] = true;
      } else if (value === 'false') {
        result[key] = false;
      } else if (!isNaN(Number(value)) && value !== '') {
        // Convert to number if it's numeric
        result[key] = Number(value);
      } else {
        result[key] = value;
      }
    } else if (part) {
      // Handle parameters without values (flags)
      result[part] = true;
    }
  }
  
  return result;
};

/**
 * Safely get a number value from the parsed data with a default value if not present
 * @param data The parsed Content-Disposition data
 * @param key The key to retrieve
 * @param defaultValue The default value to return if key doesn't exist
 * @returns The number value or default value
 */
export const getNumberValue = (
  data: Record<string, string | number | boolean> | null | undefined,
  key: string,
  defaultValue: number = 0
): number => {
  if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
    return defaultValue;
  }
  
  const value = data[key];
  if (value === undefined) {
    return defaultValue;
  }
  
  return typeof value === 'number' ? value : 
         typeof value === 'string' && !isNaN(Number(value)) ? Number(value) : 
         defaultValue;
};

/**
 * Safely get a boolean value from the parsed data with a default value if not present
 * @param data The parsed Content-Disposition data
 * @param key The key to retrieve
 * @param defaultValue The default value to return if key doesn't exist
 * @returns The boolean value or default value
 */
export const getBooleanValue = (
  data: Record<string, string | number | boolean> | null | undefined,
  key: string,
  defaultValue: boolean = false
): boolean => {
  if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
    return defaultValue;
  }
  
  const value = data[key];
  if (value === undefined) {
    return defaultValue;
  }
  
  return typeof value === 'boolean' ? value : 
         value === 'true' ? true :
         value === 'false' ? false :
         Boolean(value);
};
