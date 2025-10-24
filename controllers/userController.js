
import User from "../models/userModel.js";
import Patient from "../models/patientModel.js";
import Company from "../models/companyModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import { validationResult } from "express-validator";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();


export const registerPatient = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      username,
      email,
      phone,
      password,
      firstName,
      lastName,
      dateOfBirth,
      companyId,
      emergencyContact,
      address,
      medicalRecordNumber,
      healthConditions,
      medications,
      allergies,
      insurance,
      gender,
    } = req.body;

    console.log("Patient registration request:", req.body);

    // Validate required fields
    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

    // Verify company exists and is active
    const company = await Company.findOne({
      _id: companyId,
      status: "ACTIVE",
    }).session(session);

    if (!company) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse("Company not found or inactive", 404).send(res);
    }

    const conditions = [];
    const normalizedEmail = email?.toLowerCase().trim();

    if (phone) conditions.push({ phone });
    if (normalizedEmail) conditions.push({ email: normalizedEmail });
    if (username) conditions.push({ username });

    if ((!normalizedEmail && !phone) || !password) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse(
        "Email or phone and password are required",
        400
      ).send(res);
    }

    // Check for existing user
    const existingUser = await User.findOne(
      conditions.length ? { $or: conditions } : {},
      null,
      { session }
    );

    if (existingUser) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse(
        "Email, phone or username already registered",
        400
      ).send(res);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user with company role
    const user = await User.create(
      [
        {
          username:
            username ||
            (normalizedEmail
              ? normalizedEmail.split("@")[0]
              : `user_${Date.now()}`),
          email: normalizedEmail,
          phone,
          password: passwordHash,
          firstName,
          lastName,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
          companyRoles: [
            {
              company: new mongoose.Types.ObjectId(companyId),
              role: "patient",
              isActive: true,
              assignedAt: new Date(),
            },
          ],
        },
      ],
      { session }
    );

    const createdUser = user[0];
    console.log("User created for patient:", createdUser._id);

    // Create patient profile
    const patient = await Patient.create(
      [
        {
          user: createdUser._id,
          company: new mongoose.Types.ObjectId(companyId),
          firstName: firstName || createdUser.username,
          lastName,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
          gender,
          emergencyContact: emergencyContact || {},
          address: address || {},
          medicalRecordNumber,
          healthConditions: healthConditions || [],
          medications: medications || [],
          allergies: allergies || [],
          insurance: insurance || {},
          isPrimaryMember: true, // Default for self-registered patients
          relationshipWithPrimary: "SELF",
        },
      ],
      { session }
    );

    const createdPatient = patient[0];
    console.log("Patient registered successfully:", createdPatient._id);

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    // Generate JWT token for immediate login
    const jwtSecret = process.env.JWT_SECRET;
    const jwtExpire = process.env.JWT_EXPIRE || "7d";

    const payload = {
      id: createdUser._id,
      role: "patient",
      email: createdUser.email,
      companyRoles: createdUser.companyRoles,
    };

    // const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpire });

    // Prepare response without password
    const userResponse = createdUser.toObject();
    delete userResponse.password;

    const patientResponse = createdPatient.toObject();

    return new SuccessResponse(
      "Patient registered successfully",
      {
        // token,
        user: userResponse,
        patient: patientResponse,
      },
      201
    ).send(res);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.error("Register patient error:", error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return new ErrorResponse(
        `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
        400
      ).send(res);
    }

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error registering patient",
      500
    ).send(res);
  }
};
export const login = async (req, res) => {
  try {
    console.log("Login request:", req.body);

    const jwtSecret = process.env.JWT_SECRET;
    const jwtExpire = process.env.JWT_EXPIRE || "7d";

    const { email, phone, password, companyId } = req.body;

    // Better email normalization
    const normalizedEmail = email ? email.toLowerCase().trim() : null;
    const normalizedPhone = phone ? phone.trim() : null;

    console.log('normal', normalizedEmail,normalizedPhone, companyId);
    
    console.log("Login credentials:", {
      email: normalizedEmail,
      phone: normalizedPhone,
      companyId,
    });

    if ((!normalizedEmail && !normalizedPhone) || !password) {
      return new ErrorResponse(
        "Email or phone and password are required",
        400
      ).send(res);
    }


    console.log('the normal', normalizedEmail,normalizedPhone);
    
    // Build query conditions properly
    const conditions = [];
    if (normalizedEmail) conditions.push({ email: normalizedEmail });
    if (normalizedPhone) conditions.push({ phone: normalizedPhone });

    console.log("Query conditions:", conditions);

    console.log('or corditin', conditions);
    
    // Find user - SIMPLIFIED QUERY
    const user = await User.findOne({
      $or: conditions,
    });

    console.log("User found:", user ? user._id : "NO USER FOUND");

    if (user) {
      console.log("User details:", {
        id: user._id,
        email: user.email,
        role: user.role,
        hasPassword: !!user.password,
      });
    }

    if (!user) {
      return new ErrorResponse("Invalid credentials", 401).send(res);
    }

    // Check if user is active
    if (!user.isActive) {
      return new ErrorResponse("Account is deactivated", 403).send(res);
    }

    // Verify password
    console.log("Password verification:");
    console.log("Stored hash:", user.password ? "Exists" : "MISSING");
    console.log("Provided password length:", password.length);

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("Password match:", isMatch);

    if (!isMatch) {
      return new ErrorResponse("Invalid credentials", 401).send(res);
    }

    // Handle user roles
    let activeCompanyRole = null;
    let userRole = user.role;

    // For super admin, no company context needed
    if (user.role === "super_admin" || user.isSuperAdmin) {
      userRole = "super_admin";
      console.log("Super admin login detected");
    }
    // If user has companyRoles, use the new system
    else if (user.companyRoles && user.companyRoles.length > 0) {
      if (companyId) {
        activeCompanyRole = user.companyRoles.find(
          (role) =>
            role.company &&
            role.company.toString() === companyId &&
            role.isActive
        );

        if (!activeCompanyRole) {
          return new ErrorResponse("No access to this company", 403).send(res);
        }
        userRole = activeCompanyRole.role;
      } else {
        activeCompanyRole = user.companyRoles.find((role) => role.isActive);

        if (!activeCompanyRole) {
          return new ErrorResponse("No active company access", 403).send(res);
        }
        userRole = activeCompanyRole.role;
      }
    }

    // Prepare JWT payload
    const payload = {
      id: user._id,
      role: userRole,
      email: user.email,
      companyId: activeCompanyRole ? activeCompanyRole.company : null,
      companyRoles: user.companyRoles || [],
      isSuperAdmin: user.isSuperAdmin || user.role === "super_admin",
    };

    console.log("JWT payload:", payload);

    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpire });

    // Update last login
    await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

    // Prepare user response without password
    const userObj = user.toObject();
    delete userObj.password;

    console.log("Login successful for user:", user._id);

    const response = {
      token,
      user: userObj,
      ...(activeCompanyRole && {
        activeCompany: {
          id: activeCompanyRole.company,
          role: activeCompanyRole.role,
          department: activeCompanyRole.department,
          position: activeCompanyRole.position,
        },
      }),
    };

    return new SuccessResponse("Login successful", response, 200).send(res);
  } catch (error) {
    console.error("Login Error:", error);
    return new ErrorResponse(
      error.message || "Server error during login",
      500
    ).send(res);
  }
};
