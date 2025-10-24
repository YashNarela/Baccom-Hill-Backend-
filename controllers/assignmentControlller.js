

import Assignment from "../models/assignmentModel.js";
import Assessment from "../models/assessmentModel.js";
import Patient from "../models/patientModel.js";
import Staff from "../models/staffModel.js";
import Company from "../models/companyModel.js";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import mongoose from "mongoose";




export const assignAssessment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { assignments } = req.body;

    console.log("Bulk assignment request:", req.body);
    console.log("User making request:", req.user);

    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    // Validate required fields
    if (
      !assignments ||
      !Array.isArray(assignments) ||
      assignments.length === 0
    ) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse(
        "Assignments array is required and must not be empty",
        400
      ).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    const assignmentsToCreate = [];
    const errors = [];

    // Validate each assignment
    for (let i = 0; i < assignments.length; i++) {
      const assignmentData = assignments[i];
      const {
        assessmentId,
        staffId,
        patientId,
        dueDate,
        priority,
        instructions,
      } = assignmentData;

      // Validate required fields for each assignment
      if (!assessmentId || !staffId || !patientId || !dueDate) {
        errors.push({
          index: i,
          error:
            "Missing required fields: assessmentId, staffId, patientId, or dueDate",
        });
        continue;
      }

      try {
        // Verify assessment exists in this company
        const assessment = await Assessment.findOne({
          _id: assessmentId,
          company: companyId,
        }).session(session);

        if (!assessment) {
          errors.push({
            index: i,
            error: `Assessment not found: ${assessmentId}`,
          });
          continue;
        }

        // Verify patient exists in this company
        const patient = await Patient.findOne({
          _id: patientId,
          company: companyId,
        }).session(session);

        if (!patient) {
          errors.push({
            index: i,
            error: `Patient not found: ${patientId}`,
          });
          continue;
        }

        // Verify staff exists in this company
        const staff = await Staff.findOne({
          _id: staffId,
          company: companyId,
        }).session(session);

        if (!staff) {
          errors.push({
            index: i,
            error: `Staff not found: ${staffId}`,
          });
          continue;
        }

        // Check if assignment already exists for this assessment
        const existingAssignment = await Assignment.findOne({
          assessment: assessmentId,
          company: companyId,
        }).session(session);

        if (existingAssignment) {
          errors.push({
            index: i,
            error: `Assignment already exists for assessment: ${assessmentId}`,
          });
          continue;
        }

        // Create assignment data
        assignmentsToCreate.push({
          assessment: new mongoose.Types.ObjectId(assessmentId),
          staff: new mongoose.Types.ObjectId(staffId),
          patient: new mongoose.Types.ObjectId(patientId),
          company: companyId,
          assignedBy: new mongoose.Types.ObjectId(req.user.id),
          dueDate: new Date(dueDate),
          priority: priority || "medium",
          status: "assigned",
          instructions: instructions || "",
        });
      } catch (error) {
        errors.push({
          index: i,
          error: error.message,
        });
      }
    }

    // If all assignments have errors, abort
    if (assignmentsToCreate.length === 0 && errors.length > 0) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse("All assignments failed validation", 400, {
        errors,
      }).send(res);
    }

    // Create assignments in bulk
    const assignmentResults = await Assignment.insertMany(assignmentsToCreate, {
      session,
    });

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    console.log(`Successfully created ${assignmentResults.length} assignments`);

    // Populate the response
    const populatedAssignments = await Assignment.find({
      _id: { $in: assignmentResults.map((a) => a._id) },
    })
      .populate({
        path: "assessment",
        select: "type version status scheduledDate",
        populate: [
          {
            path: "patient",
            select: "firstName lastName",
            populate: {
              path: "user",
              select: "firstName lastName",
            },
          },
        ],
      })
      .populate({
        path: "patient",
        select: "firstName lastName medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("assignedBy", "firstName lastName")
      .populate("company", "name code");

    const response = {
      assignments: populatedAssignments,
      count: assignmentResults.length,
      totalRequested: assignments.length,
      errors: errors.length > 0 ? errors : undefined,
    };

    return new SuccessResponse(
      `Successfully assigned ${assignmentResults.length} out of ${assignments.length} assessments`,
      response,
      201
    ).send(res);
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.error("Error creating bulk assignments:", error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error creating bulk assignments",
      500
    ).send(res);
  }
};

export const getAssignments = async (req, res) => {
  try {
    const {
     
      status,
      priority,
      staffId,
      patientId,
      page = 1,
      limit = 10,
      overdueOnly = false,
    } = req.body;

    console.log("Get assignments request:", req.body);
    console.log('req user', req.user);
    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    console.log('has',hasCompanyAccess);
    
    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    // Build filter
    let filter = { company: companyId };

    if (status) {
      filter.status = status;
    }

    if (priority) {
      filter.priority = priority;
    }

    if (staffId) {
      filter.staff = staffId;
    }

    if (patientId) {
      filter.patient = patientId;
    }

    // Overdue assignments filter
    if (overdueOnly) {
      filter.dueDate = { $lt: new Date() };
      filter.status = { $in: ["assigned", "in_progress"] };
    }

    // Pagination
    const skip = (page - 1) * limit;

    const assignments = await Assignment.find(filter)
      .populate({
        path: "assessment",
        select: "type version status scheduledDate",
        populate: [
          {
            path: "patient",
            select: "firstName lastName",
            populate: {
              path: "user",
              select: "firstName lastName",
            },
          },
        ],
      })
      .populate({
        path: "patient",
        select: "firstName lastName medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("assignedBy", "firstName lastName")
      .populate("company", "name code")
      .sort({ dueDate: 1, priority: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Assignment.countDocuments(filter);

    const response = {
      assignments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };

    console.log(
      `Found ${assignments.length} assignments out of ${total} total`
    );

    return new SuccessResponse(
      "Assignments fetched successfully",
      response,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching assignments:", error);
    return new ErrorResponse(
      error.message || "Error fetching assignments",
      500
    ).send(res);
  }
};

export const getStaffAssignments = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { companyId, status, priority } = req.query;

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

    // Build filter
    let filter = {
      staff: staffId,
      company: companyId,
    };

    if (status) {
      filter.status = status;
    }

    if (priority) {
      filter.priority = priority;
    }

    const assignments = await Assignment.find(filter)
      .populate({
        path: "assessment",
        select: "type version status scheduledDate formData",
        populate: {
          path: "patient",
          select: "firstName lastName dateOfBirth",
          populate: {
            path: "user",
            select: "firstName lastName",
          },
        },
      })
      .populate({
        path: "patient",
        select: "firstName lastName medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("assignedBy", "firstName lastName")
      .sort({ dueDate: 1, priority: -1 });

    return new SuccessResponse(
      "Staff assignments fetched successfully",
      assignments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching staff assignments:", error);
    return new ErrorResponse(
      error.message || "Error fetching staff assignments",
      500
    ).send(res);
  }
};


export const getPatientAssignments = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { companyId } = req.query;

    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

   
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.toString() === companyId && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    // Verify patient exists in company and user has access
    const patient = await Patient.findOne({
      _id: patientId,
      company: companyId,
    });

    if (!patient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    // For patients, only allow access to their own assignments
    if (req.user.role === "patient") {
      const patientUser = await Patient.findOne({ user: req.user.id });
      if (!patientUser || patientUser._id.toString() !== patientId) {
        return new ErrorResponse("Access denied", 403).send(res);
      }
    }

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
      .sort({ dueDate: 1 });

    return new SuccessResponse(
      "Patient assignments fetched successfully",
      assignments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient assignments:", error);
    return new ErrorResponse(
      error.message || "Error fetching patient assignments",
      500
    ).send(res);
  }
};


export const updateAssignmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, completionNotes, reminders } = req.body;

    console.log("Update assignment request:", { id, update: req.body });

    // Find the assignment first to check company access
    const existingAssignment = await Assignment.findById(id);

    if (!existingAssignment) {
      return new ErrorResponse("Assignment not found", 404).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) =>
        role.company.toString() === existingAssignment.company.toString() &&
        role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this assignment", 403).send(res);
    }

    // Build update object
    const updateFields = {};

    if (status) {
      updateFields.status = status;

      // Set completed date if marking as completed
      if (status === "completed" && !existingAssignment.completedAt) {
        updateFields.completedAt = new Date();
      }
    }

    if (completionNotes) {
      updateFields.completionNotes = completionNotes;
    }

    if (reminders && Array.isArray(reminders)) {
      updateFields.$push = { reminders: { $each: reminders } };
    }

    const assignment = await Assignment.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: "assessment",
        select: "type version status scheduledDate",
        populate: [
          {
            path: "patient",
            select: "firstName lastName",
            populate: {
              path: "user",
              select: "firstName lastName",
            },
          },
          {
            path: "staff",
            select: "department position",
            populate: {
              path: "user",
              select: "firstName lastName",
            },
          },
        ],
      })
      .populate({
        path: "patient",
        select: "firstName lastName medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("assignedBy", "firstName lastName")
      .populate("company", "name code");

    return new SuccessResponse(
      "Assignment updated successfully",
      assignment,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating assignment:", error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error updating assignment",
      500
    ).send(res);
  }
};