import { useContext, useCallback } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export const usePermissions = () => {
  const { user } = useContext(AuthContext);
  const { addToast } = useToast();

  const canPerform = useCallback((action, project) => {
    const role = (user?.activeMode || user?.role || "").toLowerCase();

    const isOwner =
      project?.user?._id === user?._id ||
      project?.user === user?._id;

    const isContractor = role === "contractor";
    const isEngineer = role === "engineer";
    const isSupplier = role === "supplier";
    const isAdmin = role === "admin";

    let allowed = false;

    if (role === "client" && action !== "view" && action !== "read") {
      return false;
    }

    if (action === "verify" || action === "verify_document") {
      allowed = isContractor || isEngineer;
    } else if (
      action === "approve_procurement" ||
      action === "reject_procurement" ||
      action === "verify_procurement"
    ) {
      allowed = isOwner || isContractor || isSupplier;
    } else if (action === "approve" || action === "reject" || action === "issue") {
      allowed = isOwner;
    } else if (action === "delete") {
      allowed = isOwner || isAdmin;
    } else if (
      action === "upload" ||
      action === "submit" ||
      action === "edit" ||
      action === "save" ||
      action === "create" ||
      action === "pay"
    ) {
      allowed = isOwner || isContractor || isEngineer || isAdmin;
    } else {
      allowed = true;
    }

    return allowed;
  }, [user]);

  const verifyAction = useCallback((action, project) => {
    const role = (user?.activeMode || user?.role || "").toLowerCase();

    // Project Owner / Manager Check
    const isOwner =
      project?.user?._id === user?._id ||
      project?.user === user?._id;


    const isContractor = role === "contractor";
    const isEngineer = role === "engineer";
    const isSupplier = role === "supplier";
    const isAdmin = role === "admin";

    let allowed = false;

    if (role === "client" && action !== "view" && action !== "read") {
      addToast("Client mode is read-only for project actions.", "error");
      return false;
    }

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
    } else if (action === "delete") {
      allowed = isOwner || isAdmin;
    } else if (
      action === "upload" ||
      action === "submit" ||
      action === "edit" ||
      action === "save" ||
      action === "create" ||
      action === "pay"
    ) {
      // Technical operations: Owner, Contractor, Engineer, Supplier, Admin
      allowed = isOwner || isContractor || isEngineer || isAdmin;
    } else {
      allowed = true;
    }

    if (!allowed) {
      addToast("You are not authorized for this action.", "error");
      return false;
    }
    return true;
  }, [user, addToast]);

  const getAllowedModes = useCallback(() => {
    const role = user && user.role ? user.role.toLowerCase() : "";
    const allowed = ["client"];

    if (user?.verified && role && role !== "client") {
      allowed.push(role);
    }

    return allowed;
  }, [user]);


  return { verifyAction, canPerform, getAllowedModes };
};

//When adding any rate ko the material fetch Supplier should choose tenant added by admin and Material added by admin supplier should choose from there and add their prices