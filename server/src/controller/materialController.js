import Material from "../models/Material.js";

// GET all materials
export const getMaterials = async (req, res) => {
  try {
    // Return admin-added materials only
    const materials = await Material.find({}); // or filter by admin
    res.json(materials); // array of {_id, name, ...}
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// CREATE material
export const createMaterial = async (req, res) => {
  try {
    const material = await Material.create({ ...req.body, userId: req.user._id });
    res.status(201).json(material);
  } catch (err) {
    console.error("Error creating material:", err);
    res.status(500).json({ message: err.message });
  }
};

// UPDATE material
export const updateMaterial = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true,
    });

    if (!material)
      return res.status(403).json({ message: "Not authorized to update this material" });

    res.json(material);
  } catch (err) {
    console.error("Error updating material:", err);
    res.status(500).json({ message: err.message });
  }
};

// DELETE material
export const deleteMaterial = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? { _id: req.params.id }
        : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOne(filter);
    if (!material)
      return res.status(403).json({ message: "Not authorized to delete this material" });

    await material.deleteOne();
    res.json({ message: "Material deleted successfully" });
  } catch (err) {
    console.error("Error deleting material:", err);
    res.status(500).json({ message: err.message });
  }
};
