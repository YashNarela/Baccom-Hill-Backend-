import express from "express";
import auth from "../middleware/auth.js";
import {
  createAssessment,
  getPatientAssessments,
  getAllAssessments,
 
  updateAssessment,
} from "../controllers/assessmentController.js";

const router = express.Router();


router.post("/", auth(["company_admin"]), createAssessment);

router.post("/getallAssements", auth(["company_admin"]), getAllAssessments);



export default router;
