/**
 * lifecycleService.js
 * Unified API service for all 6 Nepal construction lifecycle modules.
 * All file uploads use FormData; all JSON-only calls use fetch with JSON headers.
 */

const BACKEND_URL = import.meta.env.VITE_API_URL || "";
const API = BACKEND_URL ? `${BACKEND_URL.replace(/\/+$/, "")}/api` : "/api";

const authHeaders = (token) => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

const handleResponse = async (res) => {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

// ─────────────────────────────────────────────────────────────────────────────
// LEGAL DOCUMENTS
// ─────────────────────────────────────────────────────────────────────────────

/** Upload a single legal document file for a project */
export const uploadLegalDoc = async (token, projectId, docType, file) => {
  const form = new FormData();
  form.append("projectId", projectId);
  form.append("docType", docType);
  form.append("file", file);
  const res = await fetch(`${API}/legal-docs`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Get legal documents for a project */
export const getLegalDocs = async (token, projectId) => {
  const res = await fetch(`${API}/legal-docs?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Admin/engineer: review entire legal doc record */
export const reviewLegalDocs = async (token, id, overallStatus, remarks) => {
  const res = await fetch(`${API}/legal-docs/${id}/review`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ overallStatus, remarks }),
  });
  return handleResponse(res);
};

/** Admin/engineer: update individual document item status */
export const reviewDocumentItem = async (token, id, docId, status, remarks) => {
  const res = await fetch(`${API}/legal-docs/${id}/documents/${docId}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ status, remarks }),
  });
  return handleResponse(res);
};

// ─────────────────────────────────────────────────────────────────────────────
// SITE SURVEY
// ─────────────────────────────────────────────────────────────────────────────

/** Create or update a site survey (with optional report file) */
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

  const url = isUpdate ? `${API}/surveys/${surveyData._id}` : `${API}/surveys`;
  const res = await fetch(url, {
    method: isUpdate ? "PUT" : "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Get site surveys for a project */
export const getSurveys = async (token, projectId) => {
  const res = await fetch(`${API}/surveys?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Admin/engineer: approve or reject a survey */
export const approveSurvey = async (token, id, status, remarks) => {
  const res = await fetch(`${API}/surveys/${id}/approve`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ status, remarks }),
  });
  return handleResponse(res);
};

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN PERMIT
// ─────────────────────────────────────────────────────────────────────────────

/** Create a permit record for a project */
export const createPermit = async (token, projectId) => {
  const res = await fetch(`${API}/design-permits`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({ projectId }),
  });
  return handleResponse(res);
};

/** Get permits for a project */
export const getPermits = async (token, projectId) => {
  const res = await fetch(`${API}/design-permits?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Upload a plan file to an existing permit */
export const uploadPlan = async (token, permitId, planType, file, version = "1.0") => {
  const form = new FormData();
  form.append("planType", planType);
  form.append("version", version);
  form.append("plan", file);
  const res = await fetch(`${API}/design-permits/${permitId}/upload-plan`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Submit permit for admin review */
export const submitPermit = async (token, permitId) => {
  const res = await fetch(`${API}/design-permits/${permitId}/submit`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({}),
  });
  return handleResponse(res);
};

/** Admin: approve or reject permit */
export const reviewPermit = async (token, permitId, permitStatus, remarks, rejectionReason) => {
  const res = await fetch(`${API}/design-permits/${permitId}/review`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ permitStatus, remarks, rejectionReason }),
  });
  return handleResponse(res);
};

/** Delete a plan from a permit */
export const deletePlan = async (token, permitId, planId) => {
  const res = await fetch(`${API}/design-permits/${permitId}/plans/${planId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

// ─────────────────────────────────────────────────────────────────────────────
// BOQ ESTIMATE
// ─────────────────────────────────────────────────────────────────────────────

/** Create or update a BOQ for a project */
export const saveBOQ = async (token, boqData) => {
  const isUpdate = !!boqData._id;
  const url = isUpdate ? `${API}/boq/${boqData._id}` : `${API}/boq`;
  const res = await fetch(url, {
    method: isUpdate ? "PUT" : "POST",
    headers: authHeaders(token),
    body: JSON.stringify(boqData),
  });
  return handleResponse(res);
};

/** Get BOQ for a project */
export const getBOQ = async (token, projectId) => {
  const res = await fetch(`${API}/boq?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Admin/PM: approve the BOQ */
export const approveBOQ = async (token, boqId, status = "approved", notes = "") => {
  const res = await fetch(`${API}/boq/${boqId}/approve`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ status, notes }),
  });
  return handleResponse(res);
};

// ─────────────────────────────────────────────────────────────────────────────
// STAGE INSPECTION
// ─────────────────────────────────────────────────────────────────────────────

/** Create an inspection with multiple images */
export const createInspection = async (token, inspectionData, imageFiles = []) => {
  const form = new FormData();
  Object.entries(inspectionData).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v);
  });
  imageFiles.forEach((f) => form.append("images", f));

  const res = await fetch(`${API}/inspections`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Get all inspections for a project */
export const getInspections = async (token, projectId) => {
  const res = await fetch(`${API}/inspections?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Update an existing inspection (also uploads more images) */
export const updateInspection = async (token, id, data, imageFiles = []) => {
  const form = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v !== undefined && v !== null) form.append(k, v);
  });
  imageFiles.forEach((f) => form.append("images", f));

  const res = await fetch(`${API}/inspections/${id}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Admin: pass or fail an inspection stage */
export const approveInspection = async (token, id, status, remarks) => {
  const res = await fetch(`${API}/inspections/${id}/approve`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({ status, remarks }),
  });
  return handleResponse(res);
};

// ─────────────────────────────────────────────────────────────────────────────
// COMPLETION CERTIFICATE
// ─────────────────────────────────────────────────────────────────────────────

/** Create / update completion record with as-built drawing + site photos */
export const saveCompletion = async (token, projectId, notes, asBuiltFile, photoFiles = []) => {
  const form = new FormData();
  form.append("projectId", projectId);
  if (notes) form.append("notes", notes);
  if (asBuiltFile) form.append("asBuiltDrawing", asBuiltFile);
  photoFiles.forEach((f) => form.append("finalPhotos", f));

  const res = await fetch(`${API}/completion`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  return handleResponse(res);
};

/** Get completion record for a project */
export const getCompletion = async (token, projectId) => {
  const res = await fetch(`${API}/completion?projectId=${projectId}`, {
    headers: authHeaders(token),
  });
  return handleResponse(res);
};

/** Engineer: sign off on completion */
export const engineerSignOff = async (token, certId) => {
  const res = await fetch(`${API}/completion/${certId}/engineer-signoff`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({}),
  });
  return handleResponse(res);
};

/** Admin: issue the completion certificate */
export const issueCertificate = async (token, certId) => {
  const res = await fetch(`${API}/completion/${certId}/issue`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify({}),
  });
  return handleResponse(res);
};
