
import mongoose from "mongoose";

const memberGroupSchema = new mongoose.Schema(
  {
    
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

 
    groupName: {
      type: String,
      // required: true,
    },
    groupDescription: String,

 
    primaryMember: {
      patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true,
      },
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    },

  
    familyMembers: [
      {
        patient: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Patient",
          required: true,
        },
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        relationshipWithPrimary: {
          type: String,
          enum: ["PARENT", "SON", "DAUGHTER", "SPOUSE", "SIBLING", "OTHER"],
          required: true,
        },
        isPrimaryContact: {
          type: Boolean,
          default: false,
        },
        isEmergencyContact: {
          type: Boolean,
          default: false,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],


    programs: [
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
          enum: ["ACTIVE", "COMPLETED", "CANCELLED"],
          default: "ACTIVE",
        },
     
        enrolledMembers: [
          {
            patient: {
              type: mongoose.Schema.Types.ObjectId,
              ref: "Patient",
            },
            enrollmentDate: Date,
            status: String,
          },
        ],
      },
    ],

 
    careProviders: [
      {
        staff: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Staff",
          required: true,
        },
        assignedDate: {
          type: Date,
          default: Date.now,
        },
        role: String,
      },
    ],

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Subscriber", memberGroupSchema);