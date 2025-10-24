
import mongoose from "mongoose";

const patientSchema = new mongoose.Schema(
  {
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },
    
 
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

  
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"]
    },


    isPrimaryMember: {
      type: Boolean,
      default: false,
    },
    memberGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscriber",
      default: null,
    },
    relationshipWithPrimary: {
      type: String,
      enum: ["SELF", "PARENT", "SON", "DAUGHTER", "SPOUSE", "SIBLING", "OTHER"],
      default: "SELF",
    },

  
    enrolledPrograms: [
      {
        program: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Program",
          required: true,
        },
        enrolledDate: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ["ACTIVE", "COMPLETED", "CANCELLED", "ON_HOLD"],
          default: "ACTIVE",
        },
        progress: {
          type: Number,
          min: 0,
          max: 100,
          default: 0,
        },
        notes: String,
        assignedStaff: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Staff",
        },
      },
    ],

    // Contact Information
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String,
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },

    // Medical Information
    medicalRecordNumber: String,
    healthConditions: [String],
    medications: [String],
    allergies: [String],
    insurance: {
      provider: String,
      policyNumber: String,
      groupNumber: String,
      validTo: Date,
    },

    // Service History
    serviceHistory: [
      {
        date: Date,
        type: String,
        provider: String,
        notes: String,
      },
    ],

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "DISCHARGED"],
      default: "ACTIVE",
    },
  },
  { 
    timestamps: true 
  }
);

export default mongoose.model("Patient", patientSchema);