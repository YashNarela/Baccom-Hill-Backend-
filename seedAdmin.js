import User from "./models/userModel.js";
import bcrypt from "bcryptjs";
import { connectDb } from "./config/connection.js";

await connectDb();

async function seed() {
  const exists = await User.findOne({ email: "admin@company.com" });

  console.log('exists', exists);
  
  if (exists) {
    console.log("Admin exists");
    return process.exit();
  }
  const hash = await bcrypt.hash("123456", 10);
  await User.create({
    username: "admin",
    email: "admin@company.com",
    password: hash,
    role: "admin",
  });
  console.log("Admin created: admin@company.com / admin123");
  process.exit();
}
seed();
