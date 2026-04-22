import Contractor from '../models/Contractor.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

export const getContractors = async (req, res) => {
  try {
    const filters = {};
    if (req.query.specialty) {
      filters.specialties = req.query.specialty;
    }
    if (req.query.minRating) {
      filters.rating = { $gte: Number(req.query.minRating) };
    }
    if (req.query.verified !== undefined) {
      filters.verified = req.query.verified === 'true';
    }
    const contractors = await Contractor.find(filters).sort({ featured: -1, rating: -1 });
    res.status(200).json({ success: true, data: contractors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch contractors', error: error.message });
  }
};

export const createContractor = async (req, res) => {
  try {
    const ownerId = req.user?._id || req.user?.id;
    const contractor = new Contractor({ ...req.body, ownerId });
    await contractor.save();
    res.status(201).json({ success: true, data: contractor });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create contractor', error: error.message });
  }
};

export const verifyContractor = async (req, res) => {
  try {
    const { id } = req.params;
    const { verified } = req.body;
    const contractor = await Contractor.findByIdAndUpdate(id, { verified }, { new: true });
    if (!contractor) return res.status(404).json({ success: false, message: 'Contractor not found' });

    // Notify Owner with real-time socket delivery
    if (contractor.ownerId) {
      const { notifyUsers } = await import("../utils/notifications.js");
      await notifyUsers(
        [contractor.ownerId],
        verified ? "Marketplace Profile Verified " : "Profile Status Update ℹ",
        verified
          ? `Your contractor profile "${contractor.name}" is now verified. You will now appear as a trusted partner.`
          : `The administrator has updated the status of your profile "${contractor.name}".`,
        verified ? "success" : "info",
        { event: verified ? "VERIFICATION_SUCCESS" : "VERIFICATION_UPDATE" }
      );

      // Update the user's verified status too if they are a contractor role
      if (verified) {
        await User.findByIdAndUpdate(contractor.ownerId, { verified: true });
      }
    }

    res.status(200).json({ success: true, data: contractor });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to verify contractor', error: error.message });
  }
};

/**
 * GET verified contractor users from the User collection (role=contractor, verified=true)
 * Used in project forms and assignment dropdowns
 */
export const getVerifiedContractorUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'contractor', verified: true })
      .select('-passwordHash')
      .lean();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch verified contractor users', error: error.message });
  }
};

/**
 * GET verified supplier users from the User collection (role=supplier, verified=true)
 * Used in marketplace and assignment dropdowns
 */
export const getVerifiedSupplierUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'supplier', verified: true })
      .select('-passwordHash')
      .lean();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch verified supplier users', error: error.message });
  }
};
