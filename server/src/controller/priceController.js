import Price from "../models/Price.js";

// ---------------- CREATE PRICE ----------------
export const createPrice = async (req, res) => {
  try {
    const price = await Price.create(req.body);

    // Populate fields before returning
    const populatedPrice = await Price.findById(price._id)
      .populate("companyId", "name")
      .populate("materialId", "name")
      .populate("supplierId", "name");

    res.status(201).json(populatedPrice);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create price" });
  }
};

// ---------------- GET GLOBAL PRICES ----------------
export const getGlobalPrices = async (req, res) => {
  try {
    const prices = await Price.find()
      .populate("company", "name")   // <-- exact field name
      .populate("supplier", "name"); // <-- exact field name

    res.json(prices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch global prices" });
  }
};


// ---------------- DELETE PRICE ----------------
export const deletePrice = async (req, res) => {
  try {
    await Price.findByIdAndDelete(req.params.id);
    res.json({ message: "Price deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete price" });
  }
};
