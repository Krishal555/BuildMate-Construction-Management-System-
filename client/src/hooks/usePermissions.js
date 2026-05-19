import { useContext, useCallback } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export const usePermissions = () => {
  const { user } = useContext(AuthContext);
  const { addToast } = useToast();

  const verifyAction = useCallback((action, project) => {
    const role = user?.role?.toLowerCase();
    
    // Strict Exclusion: Admin has view-only/system oversight only
    if (role === "admin") {
      addToast("You are not authorized for this action.", "error");
      return false;
    }

    // Project Owner / Manager Check
    const isOwner =
      project?.user?._id === user?._id ||
      project?.user === user?._id ||
      role === "project_manager";

    const isContractor = role === "contractor";
    const isEngineer = role === "engineer";
    const isSupplier = role === "supplier";

    let allowed = false;

    if (action === "verify" || action === "verify_document") {
      // Verification of legal documents and document-related validations: Contractor & Engineer only
      allowed = isContractor || isEngineer;
    } else if (action === "approve_procurement" || action === "reject_procurement" || action === "verify_procurement") {
      // Procurement approvals/rejections/payments: Owner/Creator, Contractor, and Supplier are all explicitly allowed
      allowed = isOwner || isContractor || isSupplier;
    } else if (action === "approve" || action === "reject" || action === "issue") {
      // Approvals/rejections and project-level decisions: Project Owner / Manager
      allowed = isOwner;
    } else if (
      action === "upload" ||
      action === "submit" ||
      action === "edit" ||
      action === "save" ||
      action === "create" ||
      action === "delete" ||
      action === "pay"
    ) {
      // Technical operations: Project Owner, Contractor, or Engineer
      allowed = isOwner || isContractor || isEngineer;
    } else {
      allowed = true;
    }

    if (!allowed) {
      addToast("You are not authorized for this action.", "error");
      return false;
    }

    return true;
  }, [user, addToast]);

  return { verifyAction };
};
