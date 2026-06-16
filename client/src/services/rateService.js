import api from "./apiClient.js";

export const fetchMarketplaceRateGroups = async (token) => {
  const result = await api.get("suppliers/marketplace/rates/grouped");
  if (!result.success) {
    throw result.message || "Request failed";
  }
  return result.data || result;
};
