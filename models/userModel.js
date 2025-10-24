
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { 
      type: String, 
      unique: true, 
      required: true 
    },
    email: { 
      type: String, 
      unique: true, 
      sparse: true 
    },
    phone: { 
      type: String, 
      unique: true, 
      sparse: true 
    },
    password: { 
      type: String, 
      required: true 
    },
    

    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    profileImage: String,
    
  
    companyRoles: [{
      company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company",
        required: true
      },
      role: {
        type: String,
        enum: ["company_admin", "staff", "caregiver", "patient", "family_member"],
        required: true
      },
      department: String,
      position: String,
      isActive: { 
        type: Boolean, 
        default: true 
      },
      assignedAt: { 
        type: Date, 
        default: Date.now 
      }
    }],
    

    isSuperAdmin: { 
      type: Boolean, 
      default: false 
    },
    
    isActive: { 
      type: Boolean, 
      default: true 
    },
    lastLogin: Date,
    deletedAt: Date,
  },
  { 
    timestamps: true 
  }
);

export default mongoose.model("User", userSchema);