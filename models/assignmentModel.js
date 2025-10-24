
import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    
    dueDate: {
      type: Date,
      required: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["assigned", "in_progress", "completed", "overdue", "cancelled"],
      default: "assigned",
    },
    
    instructions: String,
    reminders: [
      {
        sentAt: Date,
        type: String, // email, sms, push
        status: String, // sent, delivered, read
      },
    ],
    completedAt: Date,
    completionNotes: String,
  },
  { 
    timestamps: true 
  }
);

// Indexes
assignmentSchema.index({ company: 1, staff: 1, status: 1 });
assignmentSchema.index({ company: 1, patient: 1 });
assignmentSchema.index({ company: 1, dueDate: 1 });

export default mongoose.model("Assignment", assignmentSchema);