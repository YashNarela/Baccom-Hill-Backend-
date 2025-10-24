

import express from "express";
import auth from "../middleware/auth.js";
import {
  createCompany,
  updateCompany,
  getAllCompanies,
  updateCompanyStatus,
  getCompanyDetails,
} from "../controllers/superAdminController.js";

const router = express.Router();

router.post("/create-company",auth(["super_admin"]), createCompany);
router.get("/companies", auth(["super_admin"]), getAllCompanies);
router.get("/companies/:companyId", auth(["super_admin"]), getCompanyDetails);
router.put(
  "/companies/:companyId/status",
  auth(["super_admin"]),
  updateCompanyStatus
);

router.put("/companies/:companyId", auth(["super_admin"]), updateCompany);
export default router;