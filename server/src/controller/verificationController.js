import SupplierVerification from "../models/SupplierVerification.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { notifyUsers } from "../utils/notifications.js";

export const getVerifications = async (req, res) => {
  try {
    const { status, role } = req.query;
    const query = status ? { verificationStatus: status } : {};

    let verifications = await SupplierVerification.find(query)
      .populate('userId', 'name email role certificationPhoto')
      .sort({ createdAt: -1 });

    // Filter by role if requested
    if (role) {
      verifications = verifications.filter(v => v.userId?.role?.toLowerCase() === role.toLowerCase());
    }

    res.status(200).json({ success: true, count: verifications.length, data: verifications });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const submitVerification = async (req, res) => {
  try {
    const verification = await SupplierVerification.create({ ...req.body, userId: req.user.id });
    res.status(201).json({ success: true, data: verification });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};

export const updateVerificationStatus = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const adminId = req.user?.userId || req.user?._id;
    const resolvedAt = new Date();

    const verification = await SupplierVerification.findByIdAndUpdate(
      req.params.id,
      {
        verificationStatus: status,
        adminRemarks: remarks,
        verifiedBy: adminId,
        resolvedAt,
      },
      { new: true, runValidators: true }
    ).populate("userId", "name email role");

    if (!verification) return res.status(404).json({ success: false, message: "Verification not found" });

    // Notify user based on status
    if (status === "Verified") {
      const user = await User.findByIdAndUpdate(verification.userId._id || verification.userId, { verified: true }, { new: true });

      await notifyUsers(
        [verification.userId._id || verification.userId],
        "Account Verified ✅",
        `Congratulations! Your professional ${user.role} profile has been verified by the admin. You now have full access to project collaboration.`,
        "verification_success",
        { event: "VERIFICATION_SUCCESS" }
      );
    } else if (status === "Rejected") {
      await User.findByIdAndUpdate(verification.userId._id || verification.userId, { verified: false });

      await notifyUsers(
        [verification.userId._id || verification.userId],
        "Verification Rejected ❌",
        `Your professional verification request was declined. Reason: ${remarks || "Requirements not met."}. Please update your documents in settings.`,
        "verification_failure",
        { event: "VERIFICATION_REJECTED" }
      );
    }

    res.status(200).json({ success: true, data: verification });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error", error: error.message });
  }
};
