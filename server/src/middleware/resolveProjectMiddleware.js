import Inspection from "../models/Inspection.js";
import BOQEstimate from "../models/BOQEstimate.js";
import LegalDocument from "../models/LegalDocument.js";
import SiteSurvey from "../models/SiteSurvey.js";
import CompletionCertificate from "../models/CompletionCertificate.js";
import DesignPermit from "../models/DesignPermit.js";
import DailyMaterialLog from "../models/DailyMaterialLog.js";
import Document from "../models/Document.js";
import ProjectEstimate from "../models/ProjectEstimate.js";

const resolveProject = (Model, projectField = "projectId", paramKey = "_id") => {
  return async (req, res, next) => {
    try {
      const docId = req.params[paramKey === "_id" ? "id" : paramKey];
      if (!docId) {
        return res.status(400).json({ success: false, message: `${Model.modelName} ID required` });
      }
      const doc = await Model.findById(docId).select(projectField).lean();
      if (!doc) {
        return res.status(404).json({ success: false, message: `${Model.modelName} not found` });
      }
      const projectId = doc[projectField]?.toString();
      if (!projectId) {
        return res.status(400).json({ success: false, message: `${Model.modelName} has no associated project` });
      }
      req.params.projectId = projectId;
      next();
    } catch (err) {
      console.error(`resolveProject(${Model.modelName}) error:`, err.message);
      return res.status(500).json({ success: false, message: "Failed to resolve project from document" });
    }
  };
};

export const resolveInspectionProject = resolveProject(Inspection);
export const resolveBOQProject = resolveProject(BOQEstimate);
export const resolveLegalDocProject = resolveProject(LegalDocument);
export const resolveSurveyProject = resolveProject(SiteSurvey);
export const resolveCompletionProject = resolveProject(CompletionCertificate);
export const resolvePermitProject = resolveProject(DesignPermit);
export const resolveDailyLogProject = resolveProject(DailyMaterialLog, "project");
export const resolveDocumentProject = resolveProject(Document);
export const resolveEstimateProject = resolveProject(ProjectEstimate);
