import { useApp } from  '../context/useApp.js';

// Admin property management hook delegating to the unified AppContext store.
// All additions, edits, deletions, and approval status changes are saved
// in MySQL and synchronized across admin and public views.
export function useAdminProperties() {
  const {
    allProperties,
    propertiesLoading,
    propertiesError,
    addProperty,
    updateProperty,
    deleteProperty,
    approveProperty,
    rejectProperty,
  } = useApp();

  return {
    properties: allProperties,
    loading: propertiesLoading,
    error: propertiesError,
    addProperty,
    updateProperty,
    deleteProperty,
    approveProperty,
    rejectProperty,
  };
}
