import axios from "axios";

const API_PATH = "/api/suppliers/marketplace/rates/grouped";

export const fetchMarketplaceRateGroups = async (token) => {
  const response = await axios.get(API_PATH, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};
