import express from "express";
import auth from "../middleware/auth.js";
import {
  createStaff,
  getPatientList,
  assignedPatients,
  assessmentList,
} from "../controllers/adminController.js";

const router = express.Router();


router.post("/createstaff", auth(["company_admin"]), createStaff);

router.get("/getpatientlist", auth(["company_admin"]), getPatientList)

router.post("/assignpatients", auth(["company_admin"]), assignedPatients);


router.post("/assessmentslist", auth(["company_admin"]), assessmentList);

export default router;
