import express from "express";
import  auth  from "../middleware/auth.js";
import {
  getStaffProfile,
  getCompletedAssessments,
  startAssessment,
  getStaffList,
  updateStaffProfile,
  submitAssessment,
  deleteStaff,
  getStaffAssignments,
  saveAssessmentProgress,
  updateAssessment,
  reopenAssessment,
} from "../controllers/staffController.js";

const router = express.Router();



router.post(
  "/assessment/start/:assignmentId",
  auth(["staff"]),
  startAssessment
);


router.post(
  "/assessment/submit/:assignmentId",
  auth(["staff"]),
  submitAssessment
);

router.post(
  "/assessment/save/:assignmentId",
  auth(["staff"]),
  saveAssessmentProgress
);

router.get("/completed-assessments", auth(["staff"]), getCompletedAssessments);

router.get("/assignments", auth(["staff"]), getStaffAssignments);

router.get("/getstafflist", auth(["company_admin"]), getStaffList);

router.post("/editstaff", auth(["company_admin"]), updateStaffProfile);

router.post("/deletestaff", auth(["company_admin"]), deleteStaff); 

router.put("/assessment/update/:assignmentId", auth(["staff"]), updateAssessment);
router.post("/assessment/reopen/:assignmentId", auth(["staff"]), reopenAssessment); 


export default router;
