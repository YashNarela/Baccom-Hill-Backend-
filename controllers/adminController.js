

import User from "../models/userModel.js";
import Staff from "../models/staffModel.js";
import Company from "../models/companyModel.js";
import Patient from "../models/patientModel.js";
import Assessment from "../models/assessmentModel.js";
import bcrypt from "bcryptjs";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import mongoose from "mongoose";
import Subscriber from "../models/subscriberModel.js";
export const createStaff = async (req, res) => {
  try {
    const {
      username,
      email,
      phone,
      password,
      firstName,
      lastName,
      department,
      position,
      qualifications,
      certifications,
      hireDate,
      supervisor,
      // companyId, 
      employeeId,
      medicalInstitution,
      address,
    } = req.body;



    console.log("the req body of staff", req.body);
    console.log("the admin details in req.user", req.user);

    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    console.log('the company is ', companyId);
    
 
    const company = await Company.findById(companyId);
    if (!company) {
      return new ErrorResponse("Company not found", 404).send(res);
    }


    
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    const createdBy = new mongoose.Types.ObjectId(req.user.id);

  
    const conditions = [];
    const normalizedEmail = email?.toLowerCase().trim();
    if (normalizedEmail) conditions.push({ email: normalizedEmail });
    if (phone) conditions.push({ phone });
    if (username) conditions.push({ username });

    if ((!normalizedEmail && !phone) || !password) {
      return new ErrorResponse(
        "Email or phone and password are required",
        400
      ).send(res);
    }

    const existingUser = await User.findOne(
      conditions.length ? { $or: conditions } : {}
    );

    if (existingUser) {
      return new ErrorResponse(
        "Email, phone or username already registered",
        400
      ).send(res);
    }

   
    const passwordHash = await bcrypt.hash(password, 10);

  
    const user = await User.create({
      username: username || firstName || email.split("@")[0],
      email: normalizedEmail,
      ...(phone ? { phone } : {}),
      password: passwordHash,
      firstName,
      lastName,
      companyRoles: [
        {
          company: companyId,
          role: "staff",
          department,
          position,
          isActive: true,
          assignedAt: new Date(),
        },
      ],
      createdBy: createdBy,
    });

    console.log("the user created", user);

   
    const staff = await Staff.create({
      user: user._id,
      company: companyId,
      employeeId,
      department,
      position,
      qualifications: qualifications || [],
      certifications: certifications || [],
      specialization: [],
      hireDate: hireDate ? new Date(hireDate) : new Date(),
      medicalInstitution: medicalInstitution || "",
      address: address || {},
      ...(supervisor && mongoose.Types.ObjectId.isValid(supervisor)
        ? { supervisor }
        : {}),
      createdBy: createdBy,
    });

    console.log("the staff created is", staff);

    const staffResponse = {
      staff: {
        ...staff.toObject(),
        user: {
          ...user.toObject(),
          password, // raw password for admin view
        },
      },
    };

    return new SuccessResponse(
      "Staff created successfully",
      staffResponse,
      201
    ).send(res);
  } catch (error) {
    console.error("Create staff error:", error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return new ErrorResponse(
        `${field} already exists in the system.`,
        400
      ).send(res);
    }

    return new ErrorResponse(error.message || "Error creating staff", 500).send(
      res
    );
  }
};

export const getPatientList = async (req, res) => {
  try {
   

  

     const companyId = new mongoose.Types.ObjectId(req.user.companyId);
         if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

  
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId)  && role.isActive
    );

  
    
    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

  
    let filter = { company: companyId };

   
    const { search, status } = req.query;
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { medicalRecordNumber: { $regex: search, $options: "i" } },
      ];
    }

    if (status) {
      filter.status = status;
    }

    const patients = await Patient.find(filter)
      .populate("user", "email phone username firstName lastName")
      .populate("memberGroup", "groupName")
      .sort({ createdAt: -1 });

    console.log("the patients found are", patients.length);

    return new SuccessResponse(
      "Patient list fetched successfully",
      patients,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient list:", error);
    return new ErrorResponse("Error fetching patient list", 500).send(res);
  }
};

export const assignedPatients = async (req, res) => {
  try {
    console.log("req.body for patient assignment", req.body);

    const { staffId, patientIds, companyId } = req.body;

    if (!staffId || !patientIds || !companyId) {
      return new ErrorResponse(
        "Staff ID, Patient IDs and Company ID are required",
        400
      ).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.toString() === companyId && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    // Verify staff exists in this company
    const staff = await Staff.findOne({
      _id: staffId,
      company: companyId,
    });

    if (!staff) {
      return new ErrorResponse("Staff not found in this company", 404).send(
        res
      );
    }

    // Verify patients exist in this company
    const patients = await Patient.find({
      _id: { $in: patientIds },
      company: companyId,
    });

    if (patients.length !== patientIds.length) {
      return new ErrorResponse(
        "Some patients not found in this company",
        404
      ).send(res);
    }

    // Update staff's assigned patients (add to existing, avoid duplicates)
    const updatedStaff = await Staff.findByIdAndUpdate(
      staffId,
      {
        $addToSet: {
          assignedPatients: { $each: patientIds },
        },
      },
      { new: true }
    ).populate("assignedPatients");

    return new SuccessResponse(
      "Patients assigned successfully",
      updatedStaff,
      200
    ).send(res);
  } catch (error) {
    console.error("Error assigning patients:", error);
    return new ErrorResponse("Error assigning patients", 500).send(res);
  }
};

export const assessmentList = async (req, res) => {
  try {
    console.log("req.body for assessment list", req.body);

    const {
      companyId,
      patientId,
      type,
      status,
      page = 1,
      limit = 10,
    } = req.body;

    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.toString() === companyId && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    // Build filter
    let filter = { company: companyId };

    if (patientId) {
      filter.patient = patientId;
    }

    if (type) {
      filter.type = type;
    }

    if (status) {
      filter.status = status;
    }

    // Pagination
    const skip = (page - 1) * limit;

    const assessments = await Assessment.find(filter)
      .populate("patient", "firstName lastName dateOfBirth")
      .populate("staff", "department position")
      .populate("createdBy", "firstName lastName")
      .sort({ scheduledDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Assessment.countDocuments(filter);

    const response = {
      assessments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };

    return new SuccessResponse(
      "Assessment list fetched successfully",
      response,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching assessment list:", error);
    return new ErrorResponse("Error fetching assessment list", 500).send(res);
  }
};