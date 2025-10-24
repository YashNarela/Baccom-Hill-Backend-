
import mongoose from "mongoose";

const programSchema = new mongoose.Schema(
  {
    
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },

    programName: {
      type: String,
      required: true,
    },
    programSlug: {
      type: String,
      required: true,
    },
    programDescription: {
      type: String,
      required: true,
    },
    
   
    category: String,
    programObjective: String,
    eligibilityCriteria: String,
    ageGroup: String,
    genders: [String],
    programDuration: String,
    
 
    keyServicesOffered: [String],
    frequencyOfCheckups: String,
    medicationIncluded: String,
    programGuidelines: String,
    educationalMaterials: String,
    
  
    programFee: {
      type: Number,
      default: 0,
    },
    paymentPlan: String,
    

    assignedDoctor: String,
    clinicName: String,
    contactEmail: String,
    contactPhone: String,
    
  
    additionalNote: String,
    programServices: [String],
    sdohFactors: [String],
    
  
    status: {
      type: String,
      enum: ["ACTIVE", "DISABLED"],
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

export default mongoose.model("Program", programSchema);