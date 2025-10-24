

import Assessment from "../models/assessmentModel.js";
import Patient from "../models/patientModel.js";
import Staff from "../models/staffModel.js";
import Company from "../models/companyModel.js";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import mongoose from "mongoose";




export const createAssessment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { assessments, ...singleAssessmentData } = req.body;

    console.log("Assessment creation request:", req.body);
    console.log("User making request:", req.user);

    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      await session.abortTransaction();
      session.endSession();
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    let assessmentsToCreate = [];

    // Check if it's bulk creation
    if (assessments && Array.isArray(assessments)) {
      // BULK CREATION MODE
      if (assessments.length === 0) {
        await session.abortTransaction();
        session.endSession();
        return new ErrorResponse("Assessments array cannot be empty", 400).send(
          res
        );
      }

      // Validate each assessment
      for (let i = 0; i < assessments.length; i++) {
        const assessment = assessments[i];
        const { type, version, patientId, staffId, scheduledDate } = assessment;

        if (!type || !version || !patientId || !staffId || !scheduledDate) {
          await session.abortTransaction();
          session.endSession();
          return new ErrorResponse(
            `Assessment at index ${i} missing required fields: type, version, patientId, staffId, or scheduledDate`,
            400
          ).send(res);
        }

        // Verify patient exists
        const patient = await Patient.findOne({
          _id: patientId,
          company: companyId,
        }).session(session);

        if (!patient) {
          await session.abortTransaction();
          session.endSession();
          return new ErrorResponse(
            `Patient not found for assessment at index ${i}: ${patientId}`,
            404
          ).send(res);
        }

        // Verify staff exists
        const staff = await Staff.findOne({
          _id: staffId,
          company: companyId,
        }).session(session);

        if (!staff) {
          await session.abortTransaction();
          session.endSession();
          return new ErrorResponse(
            `Staff not found for assessment at index ${i}: ${staffId}`,
            404
          ).send(res);
        }

        assessmentsToCreate.push({
          type,
          version,
          patient: new mongoose.Types.ObjectId(patientId),
          staff: new mongoose.Types.ObjectId(staffId),
          company: companyId,
          status: "scheduled",
          scheduledDate: new Date(scheduledDate),
          formData: assessment.formData || new Map(),
          notes: assessment.notes || "",
          nextAssessmentDate: assessment.nextAssessmentDate
            ? new Date(assessment.nextAssessmentDate)
            : undefined,
          createdBy: new mongoose.Types.ObjectId(req.user.id),
        });
      }
    } else {
      // SINGLE CREATION MODE
      const {
        type,
        version,
        patientId,
        staffId,
        scheduledDate,
        formData,
        notes,
        nextAssessmentDate,
      } = singleAssessmentData;

      // Validate required fields for single creation
      if (!type || !version || !patientId || !staffId || !scheduledDate) {
        await session.abortTransaction();
        session.endSession();
        return new ErrorResponse(
          "Type, version, patientId, staffId, and scheduledDate are required",
          400
        ).send(res);
      }

      // Verify patient exists
      const patient = await Patient.findOne({
        _id: patientId,
        company: companyId,
      }).session(session);

      if (!patient) {
        await session.abortTransaction();
        session.endSession();
        return new ErrorResponse("Patient not found in this company", 404).send(
          res
        );
      }

      // Verify staff exists
      const staff = await Staff.findOne({
        _id: staffId,
        company: companyId,
      }).session(session);

      if (!staff) {
        await session.abortTransaction();
        session.endSession();
        return new ErrorResponse("Staff not found in this company", 404).send(
          res
        );
      }

      assessmentsToCreate.push({
        type,
        version,
        patient: new mongoose.Types.ObjectId(patientId),
        staff: new mongoose.Types.ObjectId(staffId),
        company: companyId,
        status: "scheduled",
        scheduledDate: new Date(scheduledDate),
        formData: formData || new Map(),
        notes: notes || "",
        nextAssessmentDate: nextAssessmentDate
          ? new Date(nextAssessmentDate)
          : undefined,
        createdBy: new mongoose.Types.ObjectId(req.user.id),
      });
    }

    // Create assessments
    const assessmentResults = await Assessment.insertMany(assessmentsToCreate, {
      session,
    });

    // Commit transaction
    await session.commitTransaction();
    session.endSession();

    // Populate the response
    const populatedAssessments = await Assessment.find({
      _id: { $in: assessmentResults.map((a) => a._id) },
    })
      .populate({
        path: "patient",
        select: "firstName lastName dateOfBirth medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName email phone",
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
      .populate("company", "name code");

    // Return appropriate response based on mode
    if (assessments && Array.isArray(assessments)) {
      // Bulk mode response
      return new SuccessResponse(
        `Successfully created ${assessmentResults.length} assessments`,
        {
          assessments: populatedAssessments,
          count: assessmentResults.length,
        },
        201
      ).send(res);
    } else {
      // Single mode response
      return new SuccessResponse(
        "Assessment created successfully",
        populatedAssessments[0], // Return single assessment
        201
      ).send(res);
    }
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    console.error("Error creating assessment(s):", error);

    if (error.code === 11000) {
      return new ErrorResponse("Assessment already exists", 409).send(res);
    }

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error creating assessment(s)",
      500
    ).send(res);
  }
};
export const getAllAssessments = async (req, res) => {
  try {
    const {
     
     patientId,
      staffId,
      type,
      status,
      page = 1,
      limit = 10,
      startDate,
      endDate,
    } = req.body;

    console.log("Get all assessments request:", req.body);

    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );


    console.log('has', hasCompanyAccess);
    

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    // Build filter
    let filter = { company: companyId };

    console.log('filter', filter);
    
    if (patientId) {
      filter.patient = patientId;
    }

    if (staffId) {
      filter.staff = staffId;
    }

    if (type) {
      filter.type = type;
    }

    if (status) {
      filter.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      filter.scheduledDate = {};
      if (startDate) filter.scheduledDate.$gte = new Date(startDate);
      if (endDate) filter.scheduledDate.$lte = new Date(endDate);
    }

    // Pagination
    const skip = (page - 1) * limit;

    const assessments = await Assessment.find(filter)
      .populate({
        path: "patient",
        select: "firstName lastName dateOfBirth medicalRecordNumber",
        populate: {
          path: "user",
          select: "firstName lastName email phone",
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
      .populate("company", "name code")
      .populate("createdBy", "firstName lastName")
      .sort({ scheduledDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

      console.log('assements', assessments);
      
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

    console.log(
      `Found ${assessments.length} assessments out of ${total} total`
    );

    return new SuccessResponse(
      "Assessments fetched successfully",
      response,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching assessments:", error);
    return new ErrorResponse(
      error.message || "Error fetching assessments",
      500
    ).send(res);
  }
};


export const getPatientAssessments = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { companyId } = req.query;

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

    // Verify patient exists in company and user has access
    const patient = await Patient.findOne({
      _id: patientId,
      company: companyId,
    });

    if (!patient) {
      return new ErrorResponse("Patient not found", 404).send(res);
    }

    // For patients, only allow access to their own assessments
    if (req.user.role === "patient") {
      const patientUser = await Patient.findOne({ user: req.user.id });
      if (!patientUser || patientUser._id.toString() !== patientId) {
        return new ErrorResponse("Access denied", 403).send(res);
      }
    }

    const assessments = await Assessment.find({
      patient: patientId,
      company: companyId,
    })
      .populate({
        path: "staff",
        select: "department position",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      })
      .populate("company", "name")
      .sort({ scheduledDate: -1 });

    return new SuccessResponse(
      "Patient assessments fetched successfully",
      assessments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching patient assessments:", error);
    return new ErrorResponse(
      error.message || "Error fetching patient assessments",
      500
    ).send(res);
  }
};


export const updateAssessment = async (req, res) => {
  try {
    const { id } = req.params;
    const updateFields = req.body;

    console.log("Update assessment request:", { id, updateFields });

    // Find the assessment first to check company access
    const existingAssessment = await Assessment.findById(id);

    if (!existingAssessment) {
      return new ErrorResponse("Assessment not found", 404).send(res);
    }

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) =>
        role.company.toString() === existingAssessment.company.toString() &&
        role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this assessment", 403).send(res);
    }

    // Handle form submissions for history tracking
    if (
      updateFields.formData &&
      Object.keys(updateFields.formData).length > 0
    ) {
      // Add to submission history
      const newSubmission = {
        submittedAt: new Date(),
        formData: updateFields.formData,
        submittedBy: req.user.id,
        scores: updateFields.scores || existingAssessment.scores,
        version: existingAssessment.version,
      };

      updateFields.$push = { formSubmissions: newSubmission };

      // Also update the current formData and scores
      updateFields.formData = updateFields.formData;
      if (updateFields.scores) {
        updateFields.scores = updateFields.scores;
      }

      // If marking as completed, set completed date
      if (
        updateFields.status === "completed" &&
        !existingAssessment.completedDate
      ) {
        updateFields.completedDate = new Date();
      }
    }

    const assessment = await Assessment.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    })
      .populate({
        path: "patient",
        select: "firstName lastName dateOfBirth",
        populate: {
          path: "user",
          select: "firstName lastName",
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
      .populate("company", "name code");

    return new SuccessResponse(
      "Assessment updated successfully",
      assessment,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating assessment:", error);

    if (error.name === "ValidationError") {
      const errors = Object.values(error.errors).map((err) => err.message);
      return new ErrorResponse(
        `Validation error: ${errors.join(", ")}`,
        400
      ).send(res);
    }

    return new ErrorResponse(
      error.message || "Error updating assessment",
      500
    ).send(res);
  }
};