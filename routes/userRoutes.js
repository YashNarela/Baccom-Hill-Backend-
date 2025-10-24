import express from "express";
import { registerPatient, login } from "../controllers/userController.js";
import auth from "../middleware/auth.js";
const router = express.Router();


router.post("/register/patient", registerPatient);

router.post(
  "/login",
//   auth(["company_admin", "staff", "caregiver", "patient", "family_member"]),
  login
);

export default router;
