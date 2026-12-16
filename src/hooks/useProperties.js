import { useApp } from  '../context/useApp.js';

// Shares the unified properties from AppContext across every page that needs
// the property list (Home, Properties, PropertyDetails, Favorites, Compare, Admin).
// Automatically synchronizes admin additions, edits, deletions, and approval statuses.
export function useProperties() {
  const { properties, allProperties, propertiesLoading, propertiesError } = useApp();

  return {
    properties,
    allProperties,
    loading: propertiesLoading,
    error: propertiesError,
  };
}
