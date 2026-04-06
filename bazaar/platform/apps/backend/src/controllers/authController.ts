import { Request, Response } from "express";
import crypto from "crypto";
import { User } from "../models/index";
import { Wallet } from "../models/index";
import { Store } from "../models/index";
import {
  generateTokens,
  sendSuccess,
  sendError,
  logActivity,
  generateSlug,
} from "../utils/helpers";
import { AuthRequest } from "../middleware/auth";

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password) {
      sendError(res, "Name, email and password are required");
      return;
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      sendError(res, "Email already registered");
      return;
    }

    const allowedRoles = ["CUSTOMER", "SELLER"];
    const userRole = allowedRoles.includes(role) ? role : "CUSTOMER";
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: userRole,
    });

    await Wallet.create({ user: user._id });

    if (userRole === "SELLER") {
      const slug = generateSlug(name);
      await Store.create({
        name,
        slug,
        description: "",
        owner: user._id,
        status: "PENDING",
      });
    }

    const { accessToken, refreshToken } = generateTokens(user._id.toString());
    await User.findByIdAndUpdate(user._id, { refreshToken });

    await logActivity(
      user._id.toString(),
      "USER_REGISTER",
      `New ${userRole.toLowerCase()} registered: ${email}`,
      "success",
      "User",
      user._id.toString(),
    );

    sendSuccess(
      res,
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          phone: user.phone,
          isActive: user.isActive,
        },
        accessToken,
        refreshToken,
      },
      "Registration successful",
      201,
    );
  } catch (error: any) {
    sendError(res, error.message || "Registration failed", 500);
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      sendError(res, "Email and password are required");
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password",
    );
    if (!user) {
      sendError(res, "Invalid email or password", 401);
      return;
    }
    if (!user.isActive) {
      sendError(res, "Account suspended. Contact support.", 403);
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      sendError(res, "Invalid email or password", 401);
      return;
    }

    const { accessToken, refreshToken } = generateTokens(user._id.toString());
    await User.findByIdAndUpdate(user._id, { refreshToken });

    await logActivity(
      user._id.toString(),
      "USER_LOGIN",
      `${user.role.toLowerCase()} logged in: ${email}`,
      "info",
      "User",
      user._id.toString(),
      undefined,
      req.ip,
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    sendSuccess(
      res,
      {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          isTwoFactorEnabled: user.isTwoFactorEnabled,
          isActive: user.isActive,
        },
        accessToken,
        refreshToken,
      },
      "Login successful",
    );
  } catch (error: any) {
    sendError(res, error.message || "Login failed", 500);
  }
};

export const logout = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshToken: undefined });
    }
    res.clearCookie("refreshToken");
    sendSuccess(res, null, "Logged out successfully");
  } catch {
    sendError(res, "Logout failed", 500);
  }
};

export const getProfile = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    sendSuccess(res, user);
  } catch {
    sendError(res, "Failed to get profile", 500);
  }
};

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { ...(name && { name }), ...(phone !== undefined && { phone }) },
      { new: true, runValidators: true },
    );
    sendSuccess(res, user, "Profile updated");
  } catch (error: any) {
    sendError(res, error.message || "Update failed", 500);
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      sendError(res, "Both passwords are required");
      return;
    }
    if (newPassword.length < 6) {
      sendError(res, "New password must be at least 6 characters");
      return;
    }
    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      sendError(res, "Current password is incorrect", 400);
      return;
    }
    user.password = newPassword;
    await user.save();
    sendSuccess(res, null, "Password changed successfully");
  } catch {
    sendError(res, "Failed to change password", 500);
  }
};

export const sendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      sendError(res, "Email is required");
      return;
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      sendError(res, "No account found with this email", 404);
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await User.findByIdAndUpdate(user._id, { otp, otpExpiry });

    console.log(`📧 OTP for ${email}: ${otp}`);
    sendSuccess(
      res,
      process.env.NODE_ENV === "development" ? { otp } : null,
      "OTP sent to your email",
    );
  } catch {
    sendError(res, "Failed to send OTP", 500);
  }
};

export const verifyOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      sendError(res, "Email and OTP are required");
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+otp +otpExpiry",
    );
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    if (!user.otp || user.otp !== otp) {
      sendError(res, "Invalid OTP", 400);
      return;
    }
    if (!user.otpExpiry || user.otpExpiry < new Date()) {
      sendError(res, "OTP has expired", 400);
      return;
    }

    await User.findByIdAndUpdate(user._id, {
      otp: undefined,
      otpExpiry: undefined,
      isEmailVerified: true,
    });

    const { accessToken, refreshToken } = generateTokens(user._id.toString());
    await User.findByIdAndUpdate(user._id, { refreshToken });

    const freshUser = await User.findById(user._id);
    sendSuccess(
      res,
      { user: freshUser, accessToken, refreshToken },
      "OTP verified successfully",
    );
  } catch {
    sendError(res, "OTP verification failed", 500);
  }
};

export const forgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      sendError(res, "Email is required");
      return;
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      sendError(res, "No account with this email", 404);
      return;
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    await User.findByIdAndUpdate(user._id, {
      passwordResetToken: hashedToken,
      passwordResetExpiry: new Date(Date.now() + 30 * 60 * 1000),
    });

    console.log(`🔑 Reset token for ${email}: ${resetToken}`);
    sendSuccess(
      res,
      process.env.NODE_ENV === "development" ? { resetToken } : null,
      "Reset link sent to your email",
    );
  } catch {
    sendError(res, "Failed to process request", 500);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      sendError(res, "Token and new password required");
      return;
    }
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpiry: { $gt: new Date() },
    }).select("+password");
    if (!user) {
      sendError(res, "Invalid or expired token", 400);
      return;
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpiry = undefined;
    await user.save();
    sendSuccess(res, null, "Password reset successful");
  } catch {
    sendError(res, "Password reset failed", 500);
  }
};
