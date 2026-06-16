import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true,
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  attachments: [{
    type: String, // URLs to files
  }],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

messageSchema.index({ projectId: 1 });

const Message = mongoose.model("Message", messageSchema);
export default Message;
