import express from "express";
import auth from "../middleware/auth.js";
import {

  updatePatientProfile,
  getCompanyList,
  getPatientProfile,
  getPatientAssessments,
  getPatientAssignments,
  getPatientAssessmentForms 
} from "../controllers/patientController.js";

const router = express.Router();


router.get("/admin", auth(["company_admin"]), getPatientProfile);

router.get("/company-list", getCompanyList); 

router.get("/profile", auth(["patient"]), getPatientProfile);
router.get("/assessments", auth(["patient"]), getPatientAssessments);
router.get("/assignments", auth(["patient"]), getPatientAssignments);
router.get("/assessment-forms", auth(["patient"]), getPatientAssessmentForms); 


export default router;
