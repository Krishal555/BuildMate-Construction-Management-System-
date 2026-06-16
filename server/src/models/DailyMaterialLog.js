import mongoose from "mongoose";

const dailyMaterialLogSchema = new mongoose.Schema(
    {
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        date: {
            type: Date,
            required: true,
            default: Date.now,
        },
        materials: [
            {
                materialName: { type: String, required: true },
                usedQuantity: { type: Number, required: true, default: 0 },
                leftQuantity: { type: Number, required: true, default: 0 },
                unitPrice: { type: Number, default: 0 },
                cost: { type: Number, default: 0 },
                unit: { type: String, default: "unit" },
            },
        ],
        proofImage: {
            type: String, // Base64 string or URL
        },
        notes: {
            type: String,
        },
        feedback: {
            type: String,
        },
        rating: {
            type: Number,
            min: 1,
            max: 5,
        },
    },
    { timestamps: true }
);

dailyMaterialLogSchema.index({ project: 1 });
dailyMaterialLogSchema.index({ user: 1 });
dailyMaterialLogSchema.index({ date: -1 });

export default mongoose.model("DailyMaterialLog", dailyMaterialLogSchema);
