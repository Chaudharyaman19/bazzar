import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/index";

export interface AuthRequest extends Request {
  user?: any;
}

export const protect = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    let token: string | undefined;
    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }
    if (!token) {
      res
        .status(401)
        .json({ success: false, message: "Not authorized. Please login." });
      return;
    }
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "bazaar_secret_key_min_32_chars_long",
    ) as { id: string };
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      res.status(401).json({ success: false, message: "User not found." });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ success: false, message: "Account suspended." });
      return;
    }
    req.user = user;
    next();
  } catch {
    res
      .status(401)
      .json({ success: false, message: "Invalid or expired token." });
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!roles.includes(req.user?.role)) {
      res.status(403).json({
        success: false,
        message: `Role '${req.user?.role}' is not authorized.`,
      });
      return;
    }
    next();
  };
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (token) {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "bazaar_secret_key_min_32_chars_long",
      ) as { id: string };
      req.user = await User.findById(decoded.id).select("-password");
    }
  } catch {
    /* ignore */
  }
  next();
};
