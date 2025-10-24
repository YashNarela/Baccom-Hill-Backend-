
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import { SuccessResponse, ErrorResponse } from "../utility/ApiResponse.js";
import dotenv from "dotenv";

dotenv.config();

const auth = (roles = []) => {
  return async (req, res, next) => {
    console.log("Auth Middleware Invoked", req.method, req.url);

    const jwtSecret = process.env.JWT_SECRET;
    console.log("JWT Secret configured:", !!jwtSecret);

    try {
      const token = req.headers.authorization?.split(" ")[1];

      console.log("Token received:", token ? "Yes" : "No");
console.log('role',roles);

      if (!token) {
        return new ErrorResponse("No token provided", 401).send(res);
      }

      // Verify token
      const decoded = jwt.verify(token, jwtSecret);

      console.log("Decoded token:", {
        id: decoded.id,
        role: decoded.role,
        companyId: decoded.companyId,
      });

    
      const user = await User.findById(decoded.id);

      if (!user) {
        return new ErrorResponse("User not found", 401).send(res);
      }

      if (!user.isActive) {
        return new ErrorResponse("Account is deactivated", 403).send(res);
      }

     
      req.user = {
        id: user._id,
        email: user.email,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        role: decoded.role,
        companyId: decoded.companyId, 
        companyRoles: user.companyRoles, 
        isSuperAdmin: user.isSuperAdmin,
      };

      console.log("User authenticated:", {
        id: req.user.id,
        role: req.user.role,
        companyId: req.user.companyId,
      });

     
      if (roles.length > 0) {
        const normalizedRoles = roles.map((r) => r.toLowerCase().trim());
        const userRole = req.user.role.toLowerCase().trim();

        console.log("Required roles:", normalizedRoles);
        console.log("User role:", userRole);
        console.log("Role included?", normalizedRoles.includes(userRole));

        if (!normalizedRoles.includes(userRole)) {
          return new ErrorResponse("Insufficient permissions", 403).send(res);
        }
      }

      next();
    } catch (err) {
      console.error("Auth Middleware Error:", err);

      if (err.name === "TokenExpiredError") {
        return new ErrorResponse("Token expired", 401).send(res);
      }

      if (err.name === "JsonWebTokenError") {
        return new ErrorResponse("Invalid token", 401).send(res);
      }

      return new ErrorResponse("Authentication failed", 401).send(res);
    }
  };
};

export default auth;