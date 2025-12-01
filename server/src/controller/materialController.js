import Material from "../models/Material.js";

// GET all materials for logged-in user (admin sees all)
export const getMaterials = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { userId: req.user._id };
    const materials = await Material.find(filter).sort({ name: 1 });
    res.json({ materials });
  } catch (err) {
    console.error("Error fetching materials:", err);
    res.status(500).json({ message: err.message });
  }
};

// CREATE material (user becomes the owner)
export const createMaterial = async (req, res) => {
  try {
    const material = await Material.create({ ...req.body, userId: req.user._id });
    res.status(201).json(material);
  } catch (err) {
    console.error("Error creating material:", err);
    res.status(500).json({ message: err.message });
  }
};

// UPDATE material (creator or admin)
export const updateMaterial = async (req, res) => {
  try {
    const filter = req.user.role === "admin" 
      ? { _id: req.params.id } 
      : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true,
    });

    if (!material) return res.status(403).json({ message: "Not authorized to update this material" });
    res.json(material);
  } catch (err) {
    console.error("Error updating material:", err);
    res.status(500).json({ message: err.message });
  }
};

// DELETE material (creator or admin)
export const deleteMaterial = async (req, res) => {
  try {
    const filter = req.user.role === "admin" 
      ? { _id: req.params.id } 
      : { _id: req.params.id, userId: req.user._id };

    const material = await Material.findOne(filter);
    if (!material) return res.status(403).json({ message: "Not authorized to delete this material" });

    await material.deleteOne();
    res.json({ message: "Material deleted successfully" });
  } catch (err) {
    console.error("Error deleting material:", err);
    res.status(500).json({ message: err.message });
  }
};
