import { useContext, useCallback } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export const usePermissions = () => {
  const { user } = useContext(AuthContext);
  const { addToast } = useToast();

  const verifyAction = useCallback((action, project) => {
    const role = user && user.role ? user.role.toLowerCase() : "";

    // Project Owner / Manager Check
    const isOwner =
      project?.user?._id === user?._id ||
      project?.user === user?._id;


    const isContractor = role === "contractor";
    const isEngineer = role === "engineer";
    const isSupplier = role === "supplier";
    const isAdmin = role === "admin";

    let allowed = false;

    if (action === "verify" || action === "verify_document") {
      // Verification: Contractor & Engineer only
      allowed = isContractor || isEngineer;
    } else if (
      action === "approve_procurement" ||
      action === "reject_procurement" ||
      action === "verify_procurement"
    ) {
      // Procurement approvals/rejections/payments: Owner, Contractor, Supplier
      allowed = isOwner || isContractor || isSupplier;
    } else if (action === "approve" || action === "reject" || action === "issue") {
      // Project-level approvals/rejections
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
      // Technical operations: Owner, Contractor, Engineer, Supplier, Admin
      allowed = isOwner || isContractor || isEngineer || isSupplier || isAdmin;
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
