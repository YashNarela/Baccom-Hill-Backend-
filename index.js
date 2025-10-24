import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import { connectDb } from "./config/connection.js";
import router from "./routes/authRoutes.js";
import helmet from "helmet";


import userRoutes from "./routes/userRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import assessmentRoutes from "./routes/assessmentRoutes.js";
import assignmentRoutes from "./routes/assignmentRoutes.js";

import  superadminRoutes from "./routes/superAdminRoutes.js"
dotenv.config();

const app = express();
app.use(helmet());
// app.use(
//   cors({
//     origin: "http://localhost:5173",
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   })
// );

app.use(cors());

app.use(
  express.json({
    strict: true,
    verify: (req, res, buf) => {
      try {
        JSON.parse(buf);
      } catch (e) {
        throw new Error("Invalid JSON");
      }
    },
  })
);

app.use((err, req, res, next) => {
  if (err.message === "Invalid JSON") {
    return res
      .status(400)
      .json({ success: false, message: "Invalid JSON format" });
  }
  next(err);
});


app.use("/api/auth", userRoutes);

app.use("/api/auth/admin",adminRoutes)

app.use("/api/patients", patientRoutes);

app.use("/api/superadmin",superadminRoutes )

app.use("/api/staff", staffRoutes);
app.use("/api/assessments", assessmentRoutes);

app.use("/api/assignments", assignmentRoutes);


const PORT = process.env.PORT || 9000;
app.listen(PORT, () => {
  console.log(`Server running on ☠️  port ${PORT}`);
});

connectDb();