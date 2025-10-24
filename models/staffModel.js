
import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String,
  },
  { _id: false }
);

const staffSchema = new mongoose.Schema(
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

 
    employeeId: String,
    department: String,
    position: String,
    qualifications: [String],
    certifications: [String],
    specialization: [String],
    hireDate: Date,


    assignedPatients: [
      { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Patient" 
      },
    ],
    
    address: addressSchema,
    medicalInstitution: String,
    
 
    supervisor: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "Staff" 
    },
    
    // Availability
    isActive: {
      type: Boolean,
      default: true,
    },
    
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

export default mongoose.model("Staff", staffSchema);