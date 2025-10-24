

import Company from "../models/companyModel.js";
import User from "../models/userModel.js";
import mongoose from "mongoose";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import bcrypt from "bcryptjs";

export const createCompany = async (req, res) => {
  try {
    const {
      companyName,
      companyCode,
      adminEmail,
      adminPassword,
      adminFirstName,
      adminLastName,
      adminPhone,
      contactEmail,
      contactPhone,
      address,
    } = req.body;

    console.log("Company creation request by super admin:", req.user.id);
    console.log("Request body:", req.body);

  
    if (!companyName || !companyCode || !adminEmail || !adminPassword) {
      return new ErrorResponse(
        "Company name, company code, admin email and password are required",
        400
      ).send(res);
    }

 
    const existingCompany = await Company.findOne({
      code: companyCode.toLowerCase(),
    });

    if (existingCompany) {
      return new ErrorResponse("Company code already exists", 400).send(res);
    }

   
    const existingAdmin = await User.findOne({
      email: adminEmail.toLowerCase(),
    });

    if (existingAdmin) {
      return new ErrorResponse("Admin email already registered", 400).send(res);
    }

 
    const passwordHash = await bcrypt.hash(adminPassword, 10);


    const company = await Company.create({
      name: companyName,
      code: companyCode.toLowerCase(),
      contactEmail: contactEmail || adminEmail,
      contactPhone: contactPhone || adminPhone,
      address: address || {},
      createdBy: req.user.id,
      status: "ACTIVE",
    });

    console.log("Company created:", company._id);

  
    const username = adminEmail.split("@")[0];


    const adminUser = await User.create({
      username,
      email: adminEmail.toLowerCase(),
      phone: adminPhone,
      password: passwordHash,
      firstName: adminFirstName,
      lastName: adminLastName,
      companyRoles: [
        {
          company: company._id,
          role: "company_admin",
          isActive: true,
          assignedAt: new Date(),
        },
      ],
      createdBy: req.user.id,
    });

    console.log("Admin user created:", adminUser._id);

 
    const companyResponse = company.toObject();
    const adminResponse = adminUser.toObject();
    delete adminResponse.password;

    return new SuccessResponse(
      "Company and admin created successfully",
      {
        company: companyResponse,
        admin: adminResponse,
      },
      201
    ).send(res);
  } catch (error) {
    console.error("Error creating company:", error);

 
    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return new ErrorResponse(`${field} already exists`, 400).send(res);
    }

    return new ErrorResponse(
      error.message || "Error creating company",
      500
    ).send(res);
  }
};


export const getAllCompanies = async (req, res) => {
  try {
    console.log("Fetching all companies for super admin:", req.user.id);

    const { page = 1, limit = 10, status } = req.query;

    // Build filter
    let filter = {};
    if (status) {
      filter.status = status;
    }

    // Pagination
    const skip = (page - 1) * limit;

    const companies = await Company.find(filter)
      .populate("createdBy", "firstName lastName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Company.countDocuments(filter);

    const response = {
      companies,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };

    return new SuccessResponse(
      "Companies fetched successfully",
      response,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching companies:", error);
    return new ErrorResponse(
      error.message || "Error fetching companies",
      500
    ).send(res);
  }
};


export const updateCompanyStatus = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { status } = req.body;

    console.log("Updating company status:", { companyId, status });

    if (!["ACTIVE", "INACTIVE", "SUSPENDED"].includes(status)) {
      return new ErrorResponse("Invalid status", 400).send(res);
    }

    const company = await Company.findByIdAndUpdate(
      companyId,
      { status },
      { new: true }
    );

    if (!company) {
      return new ErrorResponse("Company not found", 404).send(res);
    }

    return new SuccessResponse(
      "Company status updated successfully",
      company,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating company status:", error);
    return new ErrorResponse(
      error.message || "Error updating company status",
      500
    ).send(res);
  }
};


export const getCompanyDetails = async (req, res) => {
  try {
    const { companyId } = req.params;

    console.log("Fetching company details:", companyId);

    const company = await Company.findById(companyId).populate(
      "createdBy",
      "firstName lastName email"
    );

    if (!company) {
      return new ErrorResponse("Company not found", 404).send(res);
    }

    // Get admin users for this company
    const adminUsers = await User.find({
      "companyRoles.company": companyId,
      "companyRoles.role": "company_admin",
      "companyRoles.isActive": true,
    }).select("-password");

    const response = {
      company,
      adminUsers,
    };

    return new SuccessResponse(
      "Company details fetched successfully",
      response,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching company details:", error);
    return new ErrorResponse(
      error.message || "Error fetching company details",
      500
    ).send(res);
  }
};

export const updateCompany = async (req, res) => {
  try {
    const { companyId } = req.params;
    const {
      companyName,
      companyCode,
      adminEmail,
      adminPassword,
      adminFirstName,
      adminLastName,
      adminPhone,
      contactEmail,
      contactPhone,
      address,
    } = req.body;


    if (!companyName || !companyCode) {
      return res.status(400).json({
        success: false,
        message: "Company name and code are required",
      });
    }

 
    const existingCompany = await Company.findById(companyId);
    if (!existingCompany) {
      return res.status(404).json({
        success: false,
        message: "Company not found",
      });
    }

    // Check if company code is already taken by another company
    if (companyCode !== existingCompany.code) {
      const codeExists = await Company.findOne({
        code: companyCode,
        _id: { $ne: companyId },
      });
      if (codeExists) {
        return res.status(400).json({
          success: false,
          message: "Company code already exists",
        });
      }
    }


    const updatedCompany = await Company.findByIdAndUpdate(
      companyId,
      {
        name: companyName,
        code: companyCode,
        contactEmail,
        contactPhone,
        address: {
          street: address?.street || existingCompany.address?.street,
          city: address?.city || existingCompany.address?.city,
          state: address?.state || existingCompany.address?.state,
          zipCode: address?.zipCode || existingCompany.address?.zipCode,
          country: address?.country || existingCompany.address?.country,
        },
      },
      { new: true, runValidators: true }
    );

    // Update admin user if provided
    if (adminEmail || adminFirstName || adminLastName || adminPhone) {
      // Find the admin user for this company
      const adminUser = await User.findOne({
        "companyRoles.company": companyId,
        "companyRoles.role": "company_admin",
      });

      if (adminUser) {
        const updateData = {};

        if (adminEmail) updateData.email = adminEmail;
        if (adminFirstName) updateData.firstName = adminFirstName;
        if (adminLastName) updateData.lastName = adminLastName;
        if (adminPhone) updateData.phone = adminPhone;

        // Only update password if provided
        if (adminPassword) {
          const salt = await bcrypt.genSalt(10);
          updateData.password = await bcrypt.hash(adminPassword, salt);
        }

        await User.findByIdAndUpdate(adminUser._id, updateData);
      }
    }

    res.status(200).json({
      success: true,
      message: "Company updated successfully",
      data: updatedCompany,
    });
  } catch (error) {
    console.error("Error updating company:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};