import api from "./apiClient.js";

const apiFetch = async (promise) => {
  const result = await promise;
  if (!result.success) {
    throw new Error(result.message || "Request failed");
  }
  return result.data || result;
};

export const uploadLegalDoc = async (token, projectId, docType, file) => {
  const form = new FormData();
  form.append("projectId", projectId);
  form.append("docType", docType);
  form.append("file", file);
  return apiFetch(api.post("legal-docs", form, true));
};

export const getLegalDocs = async (token, projectId) =>
  apiFetch(api.get(`legal-docs?projectId=${projectId}`));

export const reviewLegalDocs = async (token, id, overallStatus, remarks) =>
  apiFetch(api.put(`legal-docs/${id}/review`, { overallStatus, remarks }));

export const reviewDocumentItem = async (token, id, docId, status, remarks) =>
  apiFetch(api.put(`legal-docs/${id}/documents/${docId}`, { status, remarks }));

export const saveSurvey = async (token, surveyData, reportFile = null) => {
  const isUpdate = !!surveyData._id;
  const form = new FormData();
  Object.entries(surveyData).forEach(([key, value]) => {
    if (key === "_id") return;
    if (typeof value === "object" && value !== null && !(value instanceof File)) {
      form.append(key, JSON.stringify(value));
    } else if (value !== undefined && value !== null) {
      form.append(key, value);
    }
  });
  if (reportFile) form.append("surveyReport", reportFile);
  return apiFetch(
    isUpdate
      ? api.put(`surveys/${surveyData._id}`, form, true)
      : api.post("surveys", form, true)
  );
};

export const getSurveys = async (token, projectId) =>
  apiFetch(api.get(`surveys?projectId=${projectId}`));

export const approveSurvey = async (token, id, status, remarks) =>
  apiFetch(api.put(`surveys/${id}/approve`, { status, remarks }));

export const createPermit = async (token, projectId) =>
  apiFetch(api.post("design-permits", { projectId }));

export const getPermits = async (token, projectId) =>
  apiFetch(api.get(`design-permits?projectId=${projectId}`));

export const uploadPlan = async (token, permitId, planType, file, version = "1.0") => {
  const form = new FormData();
  form.append("planType", planType);
  form.append("version", version);
  form.append("plan", file);
  return apiFetch(api.post(`design-permits/${permitId}/upload-plan`, form, true));
};

export const submitPermit = async (token, permitId) =>
  apiFetch(api.put(`design-permits/${permitId}/submit`, {}));

export const reviewPermit = async (token, permitId, permitStatus, remarks, rejectionReason) =>
  apiFetch(api.put(`design-permits/${permitId}/review`, { permitStatus, remarks, rejectionReason }));

export const deletePlan = async (token, permitId, planId) =>
  apiFetch(api.delete(`design-permits/${permitId}/plans/${planId}`));

export const saveBOQ = async (token, boqData) => {
  const isUpdate = !!boqData._id;
  return apiFetch(
    isUpdate
      ? api.put(`boq/${boqData._id}`, boqData)
      : api.post("boq", boqData)
  );
};

export const getBOQ = async (token, projectId) =>
  apiFetch(api.get(`boq?projectId=${projectId}`));

export const approveBOQ = async (token, boqId, status = "approved", notes = "") =>
  apiFetch(api.put(`boq/${boqId}/approve`, { status, notes }));

export const createInspection = async (token, inspectionData, imageFiles = []) => {
  const form = new FormData();
  Object.entries(inspectionData).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v);
  });
  imageFiles.forEach((f) => form.append("images", f));
  return apiFetch(api.post("inspections", form, true));
};

export const getInspections = async (token, projectId) =>
  apiFetch(api.get(`inspections?projectId=${projectId}`));

export const updateInspection = async (token, id, data, imageFiles = []) => {
  const form = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v);
  });
  imageFiles.forEach((f) => form.append("images", f));
  return apiFetch(api.put(`inspections/${id}`, form, true));
};

export const approveInspection = async (token, id, status, remarks) =>
  apiFetch(api.put(`inspections/${id}/approve`, { status, remarks }));

export const saveCompletion = async (token, projectId, notes, asBuiltFile, photoFiles = []) => {
  const form = new FormData();
  form.append("projectId", projectId);
  if (notes) form.append("notes", notes);
  if (asBuiltFile) form.append("asBuiltDrawing", asBuiltFile);
  photoFiles.forEach((f) => form.append("finalPhotos", f));
  return apiFetch(api.post("completion", form, true));
};

export const getCompletion = async (token, projectId) =>
  apiFetch(api.get(`completion?projectId=${projectId}`));

export const engineerSignOff = async (token, certId) =>
  apiFetch(api.put(`completion/${certId}/engineer-signoff`, {}));

export const issueCertificate = async (token, certId) =>
  apiFetch(api.put(`completion/${certId}/issue`, {}));
