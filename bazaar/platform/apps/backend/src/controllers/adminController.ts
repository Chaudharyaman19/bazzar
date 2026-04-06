import { Request, Response } from "express";
import {
  User,
  Order,
  Store,
  Product,
  ActivityLog,
  Coupon,
  PlatformConfig,
  Wallet,
  Banner,
} from "../models/index";
import { AuthRequest } from "../middleware/auth";
import {
  sendSuccess,
  sendError,
  getPagination,
  paginationMeta,
  createNotification,
  logActivity,
} from "../utils/helpers";

const todayStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const thirtyDaysAgo = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

export const getAdminStats = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const today = todayStart();
    const [
      totalUsers,
      newUsersToday,
      totalOrders,
      ordersToday,
      totalStores,
      pendingStores,
      totalProducts,
      revenueResult,
      revenueByDay,
      ordersByStatus,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: today } }),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: today } }),
      Store.countDocuments({ status: "APPROVED" }),
      Store.countDocuments({ status: "PENDING" }),
      Product.countDocuments({ status: "ACTIVE" }),
      Order.aggregate([
        { $match: { status: { $ne: "CANCELLED" } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo() },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ActivityLog.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("user", "name"),
    ]);

    sendSuccess(res, {
      totalUsers,
      newUsersToday,
      totalOrders,
      ordersToday,
      totalStores,
      pendingStores,
      totalRevenue: revenueResult[0]?.total || 0,
      totalProducts,
      revenueByDay,
      ordersByStatus,
      recentActivity,
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getUsers = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, role, isActive } = req.query;
    const query: any = {};
    if (search)
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === "true";
    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-password -refreshToken"),
      User.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { users, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getUserById = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select(
      "-password -refreshToken",
    );
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    const [orders, store, wallet] = await Promise.all([
      Order.countDocuments({ user: user._id }),
      Store.findOne({ owner: user._id }),
      Wallet.findOne({ user: user._id }),
    ]);
    sendSuccess(res, {
      user,
      orders,
      store,
      walletBalance: wallet?.balance || 0,
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const suspendUser = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { reason } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true },
    );
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    await createNotification(
      user._id.toString(),
      "Account Suspended",
      `Your account has been suspended. Reason: ${reason || "Policy violation"}`,
      "system",
    );
    await logActivity(
      req.user._id.toString(),
      "USER_SUSPEND",
      `User ${user.email} suspended`,
      "warning",
      "User",
      user._id.toString(),
    );
    sendSuccess(res, user, "User suspended");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const activateUser = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true },
    );
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    await createNotification(
      user._id.toString(),
      "Account Activated",
      "Your account has been reactivated.",
      "system",
    );
    await logActivity(
      req.user._id.toString(),
      "USER_ACTIVATE",
      `User ${user.email} activated`,
      "success",
      "User",
      user._id.toString(),
    );
    sendSuccess(res, user, "User activated");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const updateUser = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { role, isActive, isEmailVerified } = req.body;
    if (
      req.params.id === req.user._id.toString() &&
      role &&
      role !== req.user.role
    ) {
      sendError(res, "Cannot change your own role");
      return;
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        ...(role && { role }),
        ...(isActive !== undefined && { isActive }),
        ...(isEmailVerified !== undefined && { isEmailVerified }),
      },
      { new: true },
    );
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    sendSuccess(res, user, "User updated");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const deleteUser = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      sendError(res, "User not found", 404);
      return;
    }
    await logActivity(
      req.user._id.toString(),
      "USER_DELETE",
      `User ${user.email} deleted`,
      "warning",
      "User",
      req.params.id,
    );
    sendSuccess(res, null, "User deleted");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getActivityLogs = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { level, action } = req.query;
    const query: any = {};
    if (level) query.level = level;
    if (action) query.action = { $regex: action, $options: "i" };
    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("user", "name email role"),
      ActivityLog.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { logs, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getCoupons = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const [coupons, total] = await Promise.all([
      Coupon.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Coupon.countDocuments(),
    ]);
    sendSuccess(
      res,
      { coupons, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const createCoupon = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const coupon = await Coupon.create({
      ...req.body,
      code: req.body.code?.toUpperCase(),
    });
    await logActivity(
      req.user._id.toString(),
      "COUPON_CREATE",
      `Coupon ${coupon.code} created`,
      "success",
      "Coupon",
      coupon._id.toString(),
    );
    sendSuccess(res, coupon, "Coupon created", 201);
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const updateCoupon = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!coupon) {
      sendError(res, "Coupon not found", 404);
      return;
    }
    sendSuccess(res, coupon, "Coupon updated");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const deleteCoupon = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    sendSuccess(res, null, "Coupon deleted");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getPlatformConfig = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create({});
    sendSuccess(res, config);
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const updatePlatformConfig = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) config = await PlatformConfig.create(req.body);
    else {
      Object.assign(config, req.body);
      await config.save();
    }
    await logActivity(
      req.user._id.toString(),
      "CONFIG_UPDATE",
      "Platform configuration updated",
      "info",
      "PlatformConfig",
    );
    sendSuccess(res, config, "Configuration updated");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};
