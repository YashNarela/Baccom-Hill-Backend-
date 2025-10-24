import express from "express";
import auth from "../middleware/auth.js";
import {
  assignAssessment,

  getAssignments,
  getStaffAssignments,
  getPatientAssignments,
  updateAssignmentStatus,
} from "../controllers/assignmentControlller.js";

const router = express.Router();


router.post("/assigntostaff", auth(["company_admin"]), assignAssessment);

router.post("/getassignmentsbystaff", auth(["company_admin"]), getAssignments);



export default router;
