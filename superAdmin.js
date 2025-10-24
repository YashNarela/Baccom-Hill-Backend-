// scripts/createSuperAdmin.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/userModel.js";
import dotenv from "dotenv";

dotenv.config();

const createSuperAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const superAdminData = {
      username: "superadmin",
      email: "superadmin@gmail.com",
      password: await bcrypt.hash("superadmin123", 10),
      role: "super_admin",
      isActive: true,
    };

    // Check if super admin already exists
    const existingSuperAdmin = await User.findOne({ role: "super_admin" });
    if (existingSuperAdmin) {
      console.log("Super admin already exists:");
      console.log(`Username: ${existingSuperAdmin.username}`);
      console.log(`Email: ${existingSuperAdmin.email}`);
      return;
    }

    // Create super admin
    const superAdmin = new User(superAdminData);
    await superAdmin.save();

    console.log("✅ Super admin created successfully!");
    console.log(`Username: ${superAdmin.username}`);
    console.log(`Email: ${superAdmin.email}`);
    console.log(`Password: admin123`);
    console.log("⚠️  Please change the password after first login!");
  } catch (error) {
    console.error("❌ Error creating super admin:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createSuperAdmin();
