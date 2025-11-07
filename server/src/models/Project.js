import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: String,
  description: String,
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  status: { type: String, enum: ["pending","ongoing","completed","delayed"], default: "pending" },
  startDate: Date,
  dueDate: Date,
  progressPercent: { type: Number, min: 0, max: 100, default: 0 }
});

const projectSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  description: String,
  location: String,
  startDate: Date,
  endDate: Date,
  status: { type: String, enum: ["planning","ongoing","completed","on-hold"], default: "planning" },
  tasks: [taskSchema],
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Project", projectSchema);
