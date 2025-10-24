

import mongoose from "mongoose";
import Staff from "../models/staffModel.js";
import User from "../models/userModel.js";
import Assessment from "../models/assessmentModel.js";
import Assignment from "../models/assignmentModel.js";
import Company from "../models/companyModel.js";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import bcrypt from "bcryptjs";


export const getStaffProfile = async (req, res) => {
  try {
    console.log("Fetching staff profile for user:", req.user.id);

    const staffId = req.params.id;
    const staff = await Staff.findById(staffId)
      .populate("user", "email phone username firstName lastName")
      .populate("company", "name code")
      .populate("supervisor", "user")
      .populate({
        path: "supervisor",
        populate: {
          path: "user",
          select: "firstName lastName",
        },
      });

    if (!staff) {
      return new ErrorResponse("Staff not found", 404).send(res);
    }

    // Validate company access for admin
    if (req.user.role === "admin") {
      const hasCompanyAccess = req.user.companyRoles.some(
        (role) =>
          role.company.toString() === staff.company.toString() && role.isActive
      );

      if (!hasCompanyAccess && !req.user.isSuperAdmin) {
        return new ErrorResponse("No access to this staff member", 403).send(
          res
        );
      }
    }

    return new SuccessResponse(
      "Staff profile fetched successfully",
      staff,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching staff profile:", error);
    return new ErrorResponse(
      error.message || "Error fetching staff profile",
      500
    ).send(res);
  }
};





export const updateStaffProfile = async (req, res) => {
  try {
    console.log("Body in updateStaffProfile:", req.body);

    const { staffId, ...updateData } = req.body;
    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    if (!staffId || !companyId) {
      return new ErrorResponse(
        "Staff ID and Company ID are required",
        400
      ).send(res);
    }

  
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    console.log("has", hasCompanyAccess);

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffId);
    console.log("staff", staff_Id);

   
    const existingStaff = await Staff.findOne({
      _id: staff_Id,
      company: companyId,
    });
    if (!existingStaff) {
      return new ErrorResponse("Staff not found in this company", 404).send(
        res
      );
    }

  
    const userFields = {};
    const staffFields = {};

    // Define which fields belong to User model
    const userFieldNames = [
      "username",
      "email",
      "phone",
      "password",
      "firstName",
      "lastName",
    ];

    Object.keys(updateData).forEach((key) => {
      if (userFieldNames.includes(key)) {
        userFields[key] = updateData[key];
      } else {
        staffFields[key] = updateData[key];
      }
    });

    console.log("User fields to update:", userFields);
    console.log("Staff fields to update:", staffFields);

 
    if (Object.keys(userFields).length > 0) {
      const userUpdate = { ...userFields };

   
      if (userUpdate.password) {
        console.log("Updating password");
        const salt = await bcrypt.genSalt(10);
        userUpdate.password = await bcrypt.hash(userUpdate.password, salt);
      }

      console.log("Updating user with:", userUpdate);
      await User.findByIdAndUpdate(existingStaff.user, userUpdate, {
        new: true,
      });
    }

 
    let updatedStaff;
    if (Object.keys(staffFields).length > 0) {
      updatedStaff = await Staff.findOneAndUpdate(
        { _id: staff_Id, company: companyId },
        staffFields,
        { new: true }
      )
        .populate("user", "email phone username firstName lastName")
        .populate("company", "name code");
    } else {
    
      updatedStaff = await Staff.findById(staff_Id)
        .populate("user", "email phone username firstName lastName")
        .populate("company", "name code");
    }

    console.log("Final updated staff:", updatedStaff);

    return new SuccessResponse(
      "Staff profile updated successfully",
      updatedStaff,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating staff profile:", error);

    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return new ErrorResponse(`${field} already exists`, 400).send(res);
    }

    return new ErrorResponse(
      error.message || "Error updating staff profile",
      500
    ).send(res);
  }
};
export const getStaffList = async (req, res) => {
  try {
    console.log('req.user',req.user);
    
    console.log("Fetching staff list for user:", req.user.id);

    const  companyId=new mongoose.Types.ObjectId(req.user.companyId)
   console.log('companyId',companyId);
   

    if (!companyId) {
      return new ErrorResponse("Company ID is required", 400).send(res);
    }

    // Validate company access
    // const hasCompanyAccess = req.user.companyRoles.some(
    //   (role) => role.company.toString() === companyId && role.isActive
    // );
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    console.log('has ', hasCompanyAccess);
    
    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    console.log('above staff');
    
    const staff = await Staff.find({ company: companyId })
      .populate("user", "email phone username firstName lastName")
      .populate("company", "name code")
      .populate("supervisor", "user")
      .sort({ createdAt: -1 });

    console.log(`Found ${staff.length} staff members`);

    return new SuccessResponse(
      "Staff list fetched successfully",
      staff,
      200
    ).send(res);
  } catch (error) {
    console.error("Get staff list error:", error);
    return new ErrorResponse(
      error.message || "Error fetching staff list",
      500
    ).send(res);
  }
};

export const deleteStaff = async (req, res) => {
  try {

    const companyId = new mongoose.Types.ObjectId(req.user.companyId);

    const { staffId} = req.body;

    if (!staffId || !companyId) {
      return new ErrorResponse(
        "Staff ID and Company ID are required",
        400
      ).send(res);
    }

    console.log("Deleting staff:", { staffId, companyId });

    // Validate company access
    const hasCompanyAccess = req.user.companyRoles.some(
      (role) => role.company.equals(companyId) && role.isActive
    );

    if (!hasCompanyAccess && !req.user.isSuperAdmin) {
      return new ErrorResponse("No access to this company", 403).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffId);

    const staff = await Staff.findOne({ _id: staff_Id, company: companyId });
    if (!staff) {
      return new ErrorResponse("Staff not found in this company", 404).send(
        res
      );
    }

    // 1️⃣ Delete the Staff document
    await Staff.findByIdAndDelete(staff_Id);

    // 2️⃣ Update user's company role to inactive instead of deleting
    await User.findByIdAndUpdate(staff.user, {
      $pull: {
        companyRoles: { company: companyId },
      },
    });

    return new SuccessResponse(
      "Staff deleted successfully",
      { staffId: staff_Id },
      200
    ).send(res);
  } catch (error) {
    console.error("Delete staff error:", error);
    return new ErrorResponse(error.message || "Error deleting staff", 500).send(
      res
    );
  }
};



export const getStaffAssignments = async (req, res) => {
  try {
    console.log("Fetching staff assignments for user:", req.user.id);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: userId });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);
    const companyId = staffModel.company;

    console.log("Staff ID:", staff_Id, "Company ID:", companyId);

    const assignments = await Assignment.find({
      staff: staff_Id,
      company: companyId,
      status: { $in: ["assigned", "in_progress"] },
    })
      .populate({
        path: "assessment",
        select:
          "type version status scheduledDate formData formSubmissions scores attachments notes",
        populate: [
          {
            path: "patient",
            select:
              "firstName lastName dateOfBirth medicalRecordNumber gender address emergencyContact healthConditions medications allergies insurance",
            populate: {
              path: "user",
              select:
                "firstName lastName username email phone dateOfBirth profileImage",
            },
          },
          {
            path: "staff",
            select: "department position employeeId",
            populate: {
              path: "user",
              select: "firstName lastName username email phone",
            },
          },
          {
            path: "createdBy",
            select: "firstName lastName username email",
          },
        ],
      })
      .populate({
        path: "patient",
        select:
          "firstName lastName dateOfBirth medicalRecordNumber gender address emergencyContact healthConditions medications allergies insurance enrolledPrograms",
        populate: {
          path: "user",
          select:
            "firstName lastName username email phone dateOfBirth profileImage",
        },
      })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName username email phone",
        },
      })
      .populate("assignedBy", "firstName lastName username email")
      .populate("company", "name code address phone")
      .sort({ dueDate: 1, priority: -1 });

    console.log(`Found ${assignments.length} assignments for staff`);

    return new SuccessResponse(
      "Staff assignments fetched successfully",
      assignments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching staff assignments:", error);
    return new ErrorResponse(
      error.message || "Error fetching assignments",
      500
    ).send(res);
  }
};
export const startAssessment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    console.log("Starting assessment for assignment:", assignmentId);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: userId });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);
    const assign_id = new mongoose.Types.ObjectId(assignmentId);

    const assignment = await Assignment.findOne({
      _id: assign_id,
      staff: staff_Id,
      company: staffModel.company,
    });

    if (!assignment) {
      return new ErrorResponse("Assignment not found", 404).send(res);
    }

   
    assignment.status = "in_progress";
    await assignment.save();

   
    await Assessment.findByIdAndUpdate(assignment.assessment, {
      status: "in_progress",
    });

    console.log("Assessment started successfully");

    return new SuccessResponse(
      "Assessment started successfully",
      assignment,
      200
    ).send(res);
  } catch (error) {
    console.error("Error starting assessment:", error);
    return new ErrorResponse(
      error.message || "Error starting assessment",
      500
    ).send(res);
  }
};

export const submitAssessment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { formData, scores, notes, nextAssessmentDate } = req.body;

    console.log("Submitting assessment for assignment:", assignmentId);

    const assigned_id = new mongoose.Types.ObjectId(assignmentId);
    const user_id = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: user_id });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);

    const assignment = await Assignment.findOne({
      _id: assigned_id,
      staff: staff_Id,
      company: staffModel.company,
    });

    if (!assignment) {
      return new ErrorResponse("Assignment not found", 404).send(res);
    }

    // Add to form submission history
    const newSubmission = {
      submittedAt: new Date(),
      formData: formData,
      submittedBy: user_id,
      scores: scores || {},
      version: "1.0", // You might want to get this from the assessment
    };

    // Update assignment as completed
    assignment.status = "completed";
    assignment.completedAt = new Date();
    await assignment.save();

    // Update assessment with form data and history
    const updatedAssessment = await Assessment.findByIdAndUpdate(
      assignment.assessment,
      {
        status: "completed",
        completedDate: new Date(),
        formData: formData,
        $push: { formSubmissions: newSubmission },
        scores: scores || {},
        notes: notes || "",
        nextAssessmentDate: nextAssessmentDate || null,
      },
      { new: true }
    );

    console.log("Assessment submitted successfully");

    return new SuccessResponse(
      "Assessment submitted successfully",
      updatedAssessment,
      200
    ).send(res);
  } catch (error) {
    console.error("Error submitting assessment:", error);
    return new ErrorResponse(
      error.message || "Error submitting assessment",
      500
    ).send(res);
  }
};

export const saveAssessmentProgress = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { formData } = req.body;

    console.log("Saving assessment progress for assignment:", assignmentId);

    const assigned_id = new mongoose.Types.ObjectId(assignmentId);
    const user_id = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: user_id });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);

    const assignment = await Assignment.findOne({
      _id: assigned_id,
      staff: staff_Id,
      company: staffModel.company,
    });

    if (!assignment) {
      return new ErrorResponse("Assignment not found", 404).send(res);
    }

    // Update assessment with form data (save progress without completing)
    await Assessment.findByIdAndUpdate(assignment.assessment, {
      formData: formData,
      status: "in_progress",
    });

    console.log("Assessment progress saved successfully");

    return new SuccessResponse("Progress saved successfully", {}, 200).send(
      res
    );
  } catch (error) {
    console.error("Error saving progress:", error);
    return new ErrorResponse(
      error.message || "Error saving progress",
      500
    ).send(res);
  }
};




export const getCompletedAssessments = async (req, res) => {
  try {
    console.log("Fetching completed assessments for user:", req.user.id);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: userId });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);
    const companyId = staffModel.company;

    const assignments = await Assignment.find({
      staff: staff_Id,
      company: companyId,
      status: "completed",
    })
      .populate({
        path: "assessment",
        select:
          "type version status scheduledDate completedDate formData formSubmissions scores attachments notes",
        populate: [
          {
            path: "patient",
            select:
              "firstName lastName dateOfBirth medicalRecordNumber gender address emergencyContact healthConditions medications allergies insurance",
            populate: {
              path: "user",
              select:
                "firstName lastName username email phone dateOfBirth profileImage",
            },
          },
          {
            path: "staff",
            select: "department position employeeId",
            populate: {
              path: "user",
              select: "firstName lastName username email phone",
            },
          },
          {
            path: "createdBy",
            select: "firstName lastName username email",
          },
        ],
      })
      .populate({
        path: "patient",
        select:
          "firstName lastName dateOfBirth medicalRecordNumber gender address emergencyContact healthConditions medications allergies insurance enrolledPrograms",
        populate: {
          path: "user",
          select:
            "firstName lastName username email phone dateOfBirth profileImage",
        },
      })
      .populate({
        path: "staff",
        select: "department position employeeId",
        populate: {
          path: "user",
          select: "firstName lastName username email phone",
        },
      })
      .populate("assignedBy", "firstName lastName username email")
      .populate("company", "name code address phone")
      .sort({ completedAt: -1 });

    console.log(`Found ${assignments.length} completed assessments`);

    return new SuccessResponse(
      "Completed assessments fetched successfully",
      assignments,
      200
    ).send(res);
  } catch (error) {
    console.error("Error fetching completed assessments:", error);
    return new ErrorResponse(
      error.message || "Error fetching completed assessments",
      500
    ).send(res);
  }
};
export const updateAssessment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { formData, scores, notes, nextAssessmentDate } = req.body;

    console.log("Updating assessment for assignment:", assignmentId);

    const assigned_id = new mongoose.Types.ObjectId(assignmentId);
    const user_id = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: user_id });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);

    const assignment = await Assignment.findOne({
      _id: assigned_id,
      staff: staff_Id,
      company: staffModel.company,
    });

    if (!assignment) {
      return new ErrorResponse("Assignment not found", 404).send(res);
    }

    // Add to form submission history for updates
    const newSubmission = {
      submittedAt: new Date(),
      formData: formData,
      submittedBy: user_id,
      scores: scores || {},
      version: "1.0",
    };

    // Update assessment data with history
    const updatedAssessment = await Assessment.findByIdAndUpdate(
      assignment.assessment,
      {
        formData: formData,
        $push: { formSubmissions: newSubmission },
        scores: scores || {},
        notes: notes || "",
        nextAssessmentDate: nextAssessmentDate || null,
        updatedAt: new Date(),
      },
      { new: true }
    )
      .populate({
        path: "patient",
        select: "firstName lastName",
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
      });

    console.log("Assessment updated successfully");

    return new SuccessResponse(
      "Assessment updated successfully",
      updatedAssessment,
      200
    ).send(res);
  } catch (error) {
    console.error("Error updating assessment:", error);
    return new ErrorResponse(
      error.message || "Error updating assessment",
      500
    ).send(res);
  }
};

export const reopenAssessment = async (req, res) => {
  try {
    const { assignmentId } = req.params;

    console.log("Reopening assessment for assignment:", assignmentId);

    const assigned_id = new mongoose.Types.ObjectId(assignmentId);
    const user_id = new mongoose.Types.ObjectId(req.user.id);

    const staffModel = await Staff.findOne({ user: user_id });
    if (!staffModel) {
      return new ErrorResponse("Staff not found for the user", 404).send(res);
    }

    const staff_Id = new mongoose.Types.ObjectId(staffModel._id);

    const assignment = await Assignment.findOne({
      _id: assigned_id,
      staff: staff_Id,
      company: staffModel.company,
      status: "completed", // Only allow reopening completed assessments
    });

    if (!assignment) {
      return new ErrorResponse("Completed assignment not found", 404).send(res);
    }

    // Reopen assignment
    assignment.status = "in_progress";
    assignment.completedAt = null;
    await assignment.save();

    // Reopen assessment
    const reopenedAssessment = await Assessment.findByIdAndUpdate(
      assignment.assessment,
      {
        status: "in_progress",
        completedDate: null,
        updatedAt: new Date(),
      },
      { new: true }
    );

    console.log("Assessment reopened successfully");

    return new SuccessResponse(
      "Assessment reopened successfully",
      { assignment, assessment: reopenedAssessment },
      200
    ).send(res);
  } catch (error) {
    console.error("Error reopening assessment:", error);
    return new ErrorResponse(
      error.message || "Error reopening assessment",
      500
    ).send(res);
  }
};