import jwt from "jsonwebtoken";
import { Response } from "express";
import { Notification } from "../models/index";
import { ActivityLog } from "../models/index";

// ─── JWT ───────────────────────────────────────────────────
export const generateTokens = (userId: string) => {
  const accessToken = jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || "bazaar_secret_key_min_32_chars_long",
    { expiresIn: (process.env.JWT_EXPIRE || "7d") as any },
  );

  const refreshToken = jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET || "bazaar_refresh_secret_min_32_chars",
    { expiresIn: (process.env.JWT_REFRESH_EXPIRE || "30d") as any },
  );

  return { accessToken, refreshToken };
};
// ─── API Response helpers ──────────────────────────────────
export const sendSuccess = (
  res: Response,
  data: any,
  message = "Success",
  statusCode = 200,
  meta?: any,
) => {
  res
    .status(statusCode)
    .json({ success: true, message, data, ...(meta && { meta }) });
};

export const sendError = (res: Response, message: string, statusCode = 400) => {
  res.status(statusCode).json({ success: false, message });
};

// ─── Slug generator ────────────────────────────────────────
export const generateSlug = (text: string): string => {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Date.now().toString(36)
  );
};

// ─── Order number ──────────────────────────────────────────
export const generateOrderNumber = (): string => {
  return (
    "BZR" + Date.now().toString().slice(-8) + Math.floor(Math.random() * 100)
  );
};

// ─── Booking number ────────────────────────────────────────
export const generateBookingNumber = (): string => {
  return "BKG" + Date.now().toString().slice(-8);
};

// ─── Create Notification ───────────────────────────────────
export const createNotification = async (
  userId: string,
  title: string,
  body: string,
  type = "system",
  data?: any,
) => {
  try {
    return await Notification.create({ user: userId, title, body, type, data });
  } catch (e) {
    console.error("Notification error:", e);
  }
};

// ─── Log Activity ──────────────────────────────────────────
export const logActivity = async (
  userId: string | undefined,
  action: string,
  description: string,
  level = "info",
  entity?: string,
  entityId?: string,
  metadata?: any,
  ipAddress?: string,
) => {
  try {
    await ActivityLog.create({
      user: userId,
      action,
      description,
      level,
      entity,
      entityId,
      metadata,
      ipAddress,
    });
  } catch (e) {
    console.error("Activity log error:", e);
  }
};

// ─── Pagination ────────────────────────────────────────────
export const getPagination = (query: any) => {
  const page = Math.max(1, parseInt(query.page as string) || 1);
  const limit = Math.min(100, parseInt(query.limit as string) || 20);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const paginationMeta = (total: number, page: number, limit: number) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
  hasNextPage: page < Math.ceil(total / limit),
  hasPrevPage: page > 1,
});
