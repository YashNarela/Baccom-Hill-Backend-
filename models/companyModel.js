
import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    code: {
      type: String,
      unique: true,
      required: true,
    }, 
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    contactEmail: String,
    contactPhone: String,
    website: String,

   
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "SUSPENDED"],
      default: "ACTIVE",
    },

    settings: {
      theme: String,
      timezone: String,
      dateFormat: String,
   
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Company", companySchema);
