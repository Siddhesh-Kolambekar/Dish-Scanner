import asyncHandler from "../middleware/async-handler.js";
import * as authService from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body || {});

  return res.status(201).json({
    message: "Registration successful",
    user,
  });
}, "Internal server error");

export const login = asyncHandler(async (req, res) => {
  const { token, user } = await authService.login(req.body || {});

  return res.status(200).json({
    message: "Login successful",
    token,
    user,
  });
}, "Internal server error");
