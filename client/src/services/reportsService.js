import api from "./apiClient.js";

export const getReports = async (token) => {
  return api.get("reports");
};
