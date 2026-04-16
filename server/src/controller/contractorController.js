import Contractor from '../models/Contractor.js';

export const getContractors = async (req, res) => {
  try {
    const filters = {};
    if (req.query.specialty) {
      filters.specialties = req.query.specialty;
    }
    if (req.query.minRating) {
      filters.rating = { $gte: Number(req.query.minRating) };
    }
    const contractors = await Contractor.find(filters).sort({ featured: -1, rating: -1 });
    res.status(200).json({ success: true, data: contractors });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch contractors', error: error.message });
  }
};

export const createContractor = async (req, res) => {
  try {
    const contractor = new Contractor(req.body);
    await contractor.save();
    res.status(201).json({ success: true, data: contractor });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create contractor', error: error.message });
  }
};
