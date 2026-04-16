import Project from "../models/Project.js";

/**
 * Lifecycle phase order for BuildMate Nepal construction workflow.
 * Each phase must be approved before the next unlocks.
 */
export const PHASE_ORDER = [
  "legal_verification",
  "site_survey",
  "design_permit",
  "boq_estimation",
  "construction",
  "inspection",
];

/**
 * Mark a phase as approved and advance lifecyclePhase to the next one.
 * If inspection is completed, project is marked Completed.
 */
export const advanceLifecycle = async (projectId, completedPhase) => {
  try {
    const project = await Project.findById(projectId);
    if (!project) return null;

    if (!project.phaseStatuses) project.phaseStatuses = {};
    project.phaseStatuses[completedPhase] = "approved";
    project.markModified("phaseStatuses");

    const currentIdx = PHASE_ORDER.indexOf(completedPhase);
    if (currentIdx >= 0 && currentIdx < PHASE_ORDER.length - 1) {
      project.lifecyclePhase = PHASE_ORDER[currentIdx + 1];
    } else if (completedPhase === "inspection") {
      project.lifecyclePhase = "completed";
      project.status = "Completed";
    }

    await project.save();
    return project;
  } catch (err) {
    console.error("advanceLifecycle error:", err);
    return null;
  }
};

/**
 * Mark a phase as rejected without changing lifecycle position.
 */
export const rejectPhase = async (projectId, phase) => {
  try {
    const project = await Project.findById(projectId);
    if (!project) return null;

    if (!project.phaseStatuses) project.phaseStatuses = {};
    project.phaseStatuses[phase] = "rejected";
    project.markModified("phaseStatuses");
    await project.save();
    return project;
  } catch (err) {
    console.error("rejectPhase error:", err);
    return null;
  }
};

/**
 * Check if a phase has been approved.
 */
export const isPhaseApproved = (project, phase) => {
  return project?.phaseStatuses?.[phase] === "approved";
};

/**
 * Get the numeric index of the current lifecycle phase.
 */
export const getPhaseIndex = (phase) => {
  if (phase === "completed") return PHASE_ORDER.length;
  return PHASE_ORDER.indexOf(phase);
};
