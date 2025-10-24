import express from "express";
const router = express.Router();
import { register ,login} from "../controllers/authController.js";

import auth from "../middleware/auth.js";
import { body } from "express-validator";

router.post(
  "/register",

 [
    body("name").notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  register
);


router.post("/login",login )

export default router;
