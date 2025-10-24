

import Patient from "../models/patientModel.js";
import Company from "../models/companyModel.js";
import User from "../models/userModel.js";
import Assessment from "../models/assessmentModel.js";
import Assignment from "../models/assignmentModel.js";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import mongoose from "mongoose";


export const getPatientProfile = async (req, res) => {
  try {
    console.log("Fetching patient profile for user:", req.user.id);
    console.log("User roles:", req.user.companyRoles);

    const userId = new mongoose.Types.ObjectId(req.user.id);

  
    let patient;
    if (req.user.role === "patient") {
      patient = await Patient.findOne({ user: userId })
        .populate("user", "username email phone firstName lastName")
        .populate("company", "name code contactEmail contactPhone")
        .populate("memberGroup", "groupName groupDescription");
    }
  
    else if (req.user.role === "admin") {
      const { patientId, companyId } = req.query;

      if (!patientId || !companyId) {
        return new ErrorResponse(
          "Patient ID and Company ID are required for admin access",
          400
        ).send(res);
      }

     
      const hasCompanyAccess = req.user.companyRoles.some(
        (role) => role.company.toString() === companyId && role.isActive
      );

      if (!hasCompanyAccess && !req.user.isSuperAdmin) {
        return new ErrorResponse("No access to this company", 403).send(res);
      }

      patient = await Patient.findOne({
        _id: patientId,
        company: companyId,
      })
        .populate("user", "username email phone firstName lastName")
        .populate("company", "name code contactEmail contactPhone")
        .populate("memberGroup", "groupName groupDescription")
        .populate(
          "enrolledPrograms.program",
          "programName programDescription category"
        );
    }

    if (!patient) {
      return new ErrorResponse("Patient profile not found", 404).send(res);
    }

    return new SuccessResponse(
      "Patient profile fetched successfully",
      patient,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient profile:", error);
    return new ErrorResponse(
      error.message || "Error fetching profile",
      500
    ).send(res);
  }
};


export const getPatientAssessments = async (req, res) => {
  try {
    console.log("Fetching patient assessments for user:", req.user.id);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    // First find the patient and their company
    const patient = await Patient.findOne({ user: userId });
    if (!patient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    const patientId = new mongoose.Types.ObjectId(patient._id);
    const companyId = patient.company;

    const assessments = await Assessment.find({
      patient: patientId,
      company: companyId,
    })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("company", "name code")
      .select("type version status scheduledDate completedDate scores notes")
      .sort({ scheduledDate: -1 });

    console.log(`Found ${assessments.length} assessments for patient`);

    return new SuccessResponse(
      "Patient assessments fetched successfully",
      assessments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient assessments:", error);
    return new ErrorResponse(
      error.message || "Error fetching assessments",
      500
    ).send(res);
  }
};


export const getPatientAssignments = async (req, res) => {
  try {
    console.log("Fetching patient assignments for user:", req.user.id);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    // First find the patient and their company
    const patient = await Patient.findOne({ user: userId });
    if (!patient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    const patientId = new mongoose.Types.ObjectId(patient._id);
    const companyId = patient.company;

    const assignments = await Assignment.find({
      patient: patientId,
      company: companyId,
    })
      .populate({
        path: "assessment",
        select: "type version status scheduledDate",
        populate: {
          path: "staff",
          select: "department position",
          populate: {
            path: "user",
            select: "firstName lastName",
          },
        },
      })
      .populate({
        path: "staff",
        select: "department position",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("assignedBy", "firstName lastName")
      .select(
        "dueDate priority status instructions completedAt completionNotes"
      )
      .sort({ dueDate: -1 });

    console.log(`Found ${assignments.length} assignments for patient`);

    return new SuccessResponse(
      "Patient assignments fetched successfully",
      assignments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient assignments:", error);
    return new ErrorResponse(
      error.message || "Error fetching assignments",
      500
    ).send(res);
  }
};


export const updatePatientProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const updateFields = req.body;

    console.log("Updating patient profile:", { id, updateFields });

    // Find the patient first to check company access
    const existingPatient = await Patient.findById(id);
    if (!existingPatient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    // Validate company access (for staff/admin) or ownership (for patient)
    if (req.user.role === "patient") {
      // Patients can only update their own profile
      const patientUser = await Patient.findOne({ user: req.user.id });
      if (!patientUser || patientUser._id.toString() !== id) {
        return new ErrorResponse("Access denied", 403).send(res);
      }
    } else {
      // Staff/Admin need company access
      const hasCompanyAccess = req.user.companyRoles.some(
        (role) =>
          role.company.toString() === existingPatient.company.toString() &&
          role.isActive
      );

      if (!hasCompanyAccess && !req.user.isSuperAdmin) {
        return new ErrorResponse("No access to this patient", 403).send(res);
      }
    }

    // Fields that patients are allowed to update
    const allowedFields = [
      "emergencyContact",
      "address",
      "healthConditions",
      "medications",
      "allergies",
      "insurance",
    ];

    // Filter update fields based on user role
    let filteredUpdateFields = {};
    if (req.user.role === "patient") {
      Object.keys(updateFields).forEach((key) => {
        if (allowedFields.includes(key)) {
          filteredUpdateFields[key] = updateFields[key];
        }
      });
    } else {
      filteredUpdateFields = updateFields;
    }

    const patient = await Patient.findByIdAndUpdate(id, filteredUpdateFields, {
      new: true,
      runValidators: true,
    })
      .populate("user", "username email phone firstName lastName")
      .populate("company", "name code")
      .populate("memberGroup", "groupName groupDescription");

    return new SuccessResponse(
      "Patient profile updated successfully",
      patient,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating patient profile:", error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error updating patient profile",
      500
    ).send(res);
  }
};

// Get company list
export const getCompanyList = async (req, res) => {
  try {
    console.log("Fetching company list");

    const companies = await Company.find({ status: "ACTIVE" })
      .select("name code contactEmail contactPhone address")
      .sort({ name: 1 });

    console.log(`Found ${companies.length} active companies`);

    return new SuccessResponse(
      "Company list fetched successfully",
      companies,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching company list:", error);
    return new ErrorResponse(
      error.message || "Error fetching company list",
      500
    ).send(res);
  }
};

// Get patient assessment forms with form data
export const getPatientAssessmentForms = async (req, res) => {
  try {
    console.log("Fetching patient assessment forms for user:", req.user.id);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    // First find the patient and their company
    const patient = await Patient.findOne({ user: userId });
    if (!patient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    const patientId = new mongoose.Types.ObjectId(patient._id);
    const companyId = patient.company;

    // Get completed assessments with form data
    const assessments = await Assessment.find({
      patient: patientId,
      company: companyId,
      status: "completed",
    })
      .populate({
        path: "staff",
        select: "department position",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("company", "name code")
      .select(
        "type version status scheduledDate completedDate formData formSubmissions scores notes"
      )
      .sort({ completedDate: -1 });

    console.log(`Found ${assessments.length} completed assessments with forms`);

    // Format response to include form data
    const formattedAssessments = assessments.map((assessment) => ({
      _id: assessment._id,
      type: assessment.type,
      version: assessment.version,
      status: assessment.status,
      scheduledDate: assessment.scheduledDate,
      completedDate: assessment.completedDate,
      staff: assessment.staff,
      scores: assessment.scores,
      notes: assessment.notes,
      formData: assessment.formData,
      formSubmissions: assessment.formSubmissions || [],
      submissionCount: assessment.formSubmissions
        ? assessment.formSubmissions.length
        : 0,
    }));

    return new SuccessResponse(
      "Patient assessment forms fetched successfully",
      formattedAssessments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient assessment forms:", error);
    return new ErrorResponse(
      error.message || "Error fetching assessment forms",
      500
    ).send(res);
  }
};