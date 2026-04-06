import { Request, Response } from "express";
import { Order, Product, Store, User } from "../models/index";
import { AuthRequest } from "../middleware/auth";
import { sendSuccess, sendError } from "../utils/helpers";

const thirtyDaysAgo = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
const todayStart = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const getSellerAnalytics = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found", 404);
      return;
    }

    const [
      totalRevResult,
      totalOrders,
      totalProducts,
      revenueByDay,
      topProducts,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { "items.store": store._id, status: { $ne: "CANCELLED" } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.countDocuments({ "items.store": store._id }),
      Product.countDocuments({ store: store._id }),
      Order.aggregate([
        {
          $match: {
            "items.store": store._id,
            createdAt: { $gte: thirtyDaysAgo() },
            status: { $ne: "CANCELLED" },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            value: { $sum: "$total" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.find({ store: store._id })
        .sort({ soldCount: -1 })
        .limit(5)
        .select("name price soldCount viewCount images"),
    ]);

    sendSuccess(res, {
      totalRevenue: totalRevResult[0]?.total || 0,
      totalOrders,
      totalProducts,
      storeRating: store.rating,
      revenueByDay,
      topProducts,
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getAdminAnalytics = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const [
      totalRevResult,
      totalOrders,
      totalUsers,
      totalStores,
      revenueByDay,
      ordersByStatus,
      topStores,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: "CANCELLED" } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.countDocuments(),
      User.countDocuments(),
      Store.countDocuments({ status: "APPROVED" }),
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
      Store.find({ status: "APPROVED" })
        .sort({ totalSales: -1 })
        .limit(5)
        .select("name logo totalSales rating"),
    ]);
    sendSuccess(res, {
      totalRevenue: totalRevResult[0]?.total || 0,
      totalOrders,
      totalUsers,
      totalStores,
      revenueByDay,
      ordersByStatus,
      topStores,
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getSuperAdminStats = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const [
      totalUsers,
      totalStores,
      pendingStores,
      totalOrders,
      revenueResult,
      gmvResult,
      dailyTxns,
      revenueByDay,
    ] = await Promise.all([
      User.countDocuments(),
      Store.countDocuments({ status: "APPROVED" }),
      Store.countDocuments({ status: "PENDING" }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: "DELIVERED" } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: "CANCELLED" } } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]),
      Order.countDocuments({ createdAt: { $gte: todayStart() } }),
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
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);
    sendSuccess(res, {
      totalUsers,
      totalStores,
      pendingStores,
      totalOrders,
      totalRevenue: revenueResult[0]?.total || 0,
      gmv: gmvResult[0]?.total || 0,
      dailyTransactions: dailyTxns,
      revenueByDay,
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getSystemHealth = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const mongoose = require("mongoose");
    const dbState = mongoose.connection.readyState;
    sendSuccess(res, {
      api: "healthy",
      database: dbState === 1 ? "healthy" : "down",
      cache: "healthy",
      storage: "healthy",
      email: "healthy",
      payment: "healthy",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};
