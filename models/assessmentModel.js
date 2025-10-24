
import mongoose from "mongoose";

const assessmentSchema = new mongoose.Schema(
  {
    
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    type: {
      type: String,
      required: true,
      enum: ["admission", "home_safety", "nutrition", "mini_nutritional"],
    },
    version: {
      type: String,
      required: true,
    },
    
   
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    
   
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "completed", "cancelled"],
      default: "scheduled",
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    completedDate: Date,
    nextAssessmentDate: Date,
    
  
    formSubmissions: [{
      submittedAt: { type: Date, default: Date.now },
      formData: { type: Map, of: mongoose.Schema.Types.Mixed },
      submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      scores: {
        screening: Number,
        total: Number,
        category: String,
      },
      version: String
    }],
    
  
    formData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
    scores: {
      screening: Number,
      total: Number,
      category: String,
    },
    

    attachments: [
      {
        filename: String,
        originalName: String,
        mimeType: String,
        size: Number,
        url: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    
    notes: String,
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { 
    timestamps: true 
  }
);


assessmentSchema.index({ company: 1, patient: 1, type: 1 });
assessmentSchema.index({ company: 1, staff: 1, status: 1 });
assessmentSchema.index({ company: 1, scheduledDate: 1 });
assessmentSchema.index({ company: 1, status: 1 });

export default mongoose.model("Assessment", assessmentSchema);