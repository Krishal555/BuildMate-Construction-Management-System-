import Company from "../models/Company.js";

// GET all companies
export const getCompanies = async (req, res) => {
  try {
    const companies = await Company.find();
    res.json(companies);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CREATE company (Admin only)
export const createCompany = async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ message: "Company name required" });

  try {
    const existing = await Company.findOne({ name });
    if (existing)
      return res.status(400).json({ message: "Company already exists" });

    const newCompany = await Company.create({ name });
    res.status(201).json(newCompany);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// UPDATE company
export const updateCompany = async (req, res) => {
  try {
    const updated = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE company
export const deleteCompany = async (req, res) => {
  try {
    await Company.findByIdAndDelete(req.params.id);
    res.json({ message: "Company deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
