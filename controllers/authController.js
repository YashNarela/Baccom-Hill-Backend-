import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import { validationResult } from "express-validator";
import bcrypt from "bcryptjs";
import User from "../models/userModel.js";

import jwt from "jsonwebtoken";

export const register = async (req, res) => {
  try {
    const jwtSecret = process.env.JWT_SECERT || "";

    const jwtExpire = process.env.JWT_EXPIRE || "";

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return new ErrorResponse("Validation failed", 400, errors.array()).send(
        res
      );
    }

    const {
      name,
      email,
      phone,
      password,
      role = "user",
      ...extraFields
    } = req.body;



    const conditions = [];



    const normalizedEmail = email?.toLowerCase().trim();

      if (phone) conditions.push({ phone });
    if (normalizedEmail) conditions.push({ email: normalizedEmail });

    if ((!normalizedEmail && !phone) || !password) {
      return new ErrorResponse(
        "Email or phone and password are required",
        400
      ).send(res);
    }
  const existingUser = await User.findOne(
  conditions.length ? { $or: conditions } : {}
);

    console.log('existing user', existingUser);
    
    if (existingUser) {
      return new ErrorResponse("Email already registered", 400).send(res);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userData = {
      name,
     password: hashedPassword,
      ...(normalizedEmail && { email: normalizedEmail }),
      ...(phone && { phone }),
      role,
      ...extraFields,
    };

    const user = await User.create(userData);

    const payload = { id: user._id, role: user.role, email: user.email };

    return new SuccessResponse(
      "User registered successfully",
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone:user?.phone,

          ...extraFields
        
        },
      },
      201
    ).send(res);
  } catch (error) {
    console.error("Register Error:", error);
    return new ErrorResponse("Server error", 500).send(res);
  }
};


export const login = async (req, res) => {
  try {

    console.log('req.body', req.body);
    

    const jwtSecret = process.env.JWT_SECRET || "keysss";
    const jwtExpire = process.env.JWT_EXPIRE || "7d"; 

   
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return new ErrorResponse("Validation failed", 400, errors.array()).send(
        res
      );
    }


    const { email, phone, password } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();

    console.log('emeaik',normalizedEmail);
    

    if ((!normalizedEmail && !phone) || !password) {
      return new ErrorResponse(
        "Email or phone and password are required",
        400
      ).send(res);
    }

  
    const user = await User.findOne({
      $or: [
        ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
        ...(phone ? [{ phone }] : []),
      ],
    });

    console.log('user', user);
    

    if (!user) {
      return new ErrorResponse("Invalid credentials", 401).send(res);
    }

   
    const isMatch = await bcrypt.compare(password, user.password);

    console.log('is Magcb', isMatch);
    
    if (!isMatch) {
      return new ErrorResponse("Invalid credentials", 401).send(res);
    }


    const payload = { id: user._id, role: user.role, email: user.email };
    const token = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpire });

 
    const userObj = user.toObject();
    delete userObj.password;


    return new SuccessResponse(
      "Login successful",
      {
        token,
        user: userObj,
      },
      200
    ).send(res);
  } catch (error) {
    console.error("Login Error:", error);
    return new ErrorResponse("Server error", 500).send(res);
  }
};
