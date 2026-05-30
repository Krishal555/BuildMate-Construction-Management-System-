import api from "./apiClient.js";

export const getMaterials = async (token) => {
  const result = await api.get("materials");
  if (!result.success) {
    return { materials: [], error: result.message || "Failed to fetch materials" };
  }
  const list = result.data || result.materials || result || [];
  return { materials: Array.isArray(list) ? list : [], error: null };
};

export const createMaterial = async (token, materialData) => {
  const result = await api.post("materials", materialData);
  if (!result.success) {
    return { error: result.message || "Failed to create material" };
  }
  return result.data || result;
};

export const updateMaterial = async (token, id, materialData) => {
  const result = await api.put(`materials/${id}`, materialData);
  if (!result.success) {
    return { error: result.message || "Failed to update material" };
  }
  return result.data || result;
};

export const deleteMaterial = async (token, id) => {
  const result = await api.delete(`materials/${id}`);
  if (!result.success) {
    return { error: result.message || "Failed to delete material" };
  }
  return result.data || result;
};
