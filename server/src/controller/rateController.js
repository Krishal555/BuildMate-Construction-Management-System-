import Rate from '../models/Rate.js';

export const getRates = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const skip = (page - 1) * limit;

    const [rates, total] = await Promise.all([
      Rate.find().skip(skip).limit(limit),
      Rate.countDocuments()
    ]);

    res.status(200).json({
      success: true,
      data: rates,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch rates', error: error.message });
  }
};

export const updateRate = async (req, res) => {
  try {
    const { key } = req.params;
    const { rate, trend } = req.body;
    
    // Create or update
    const updatedRate = await Rate.findOneAndUpdate(
      { key },
      { $set: { rate, trend, lastUpdated: new Date().toISOString().split('T')[0] } },
      { new: true, upsert: true }
    );
    
    res.status(200).json({ success: true, data: updatedRate });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update rate', error: error.message });
  }
};

export const initializeRates = async (req, res) => {
  try {
    const { defaultRates } = req.body; // Array of rate objects from BASE_RATES
    if (!defaultRates || !Array.isArray(defaultRates)) {
      return res.status(400).json({ success: false, message: 'Invalid payload' });
    }
    
    for (const r of defaultRates) {
      await Rate.findOneAndUpdate({ key: r.key }, r, { upsert: true });
    }
    res.status(200).json({ success: true, message: 'Rates initialized' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to initialize rates', error: error.message });
  }
};
