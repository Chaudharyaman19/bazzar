import { Request, Response } from "express";
import { Order, Product, Store, Wallet, Cart, User } from "../models/index";
import { AuthRequest } from "../middleware/auth";
import {
  sendSuccess,
  sendError,
  generateOrderNumber,
  createNotification,
  logActivity,
  getPagination,
  paginationMeta,
} from "../utils/helpers";

export const createOrder = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const {
      items,
      shippingAddress,
      billingAddress,
      paymentMethod,
      subtotal,
      shippingCharge,
      tax,
      total,
      notes,
    } = req.body;

    if (!items?.length) {
      sendError(res, "Order must have at least one item");
      return;
    }
    if (!shippingAddress) {
      sendError(res, "Shipping address is required");
      return;
    }
    if (!paymentMethod) {
      sendError(res, "Payment method is required");
      return;
    }

    let calcSubtotal = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const product = await Product.findById(item.product).populate("store");
      if (!product) {
        sendError(res, `Product ${item.product} not found`, 404);
        return;
      }
      if (product.stock < item.quantity) {
        sendError(
          res,
          `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        );
        return;
      }
      if (product.status !== "ACTIVE") {
        sendError(res, `"${product.name}" is not available`);
        return;
      }

      const price = Number(item.price) || product.price;
      calcSubtotal += price * item.quantity;

      const storeDoc = product.store as any;
      orderItems.push({
        product: product._id,
        name: product.name,
        sku: product.sku || "",
        store: storeDoc?._id || item.store,
        quantity: item.quantity,
        price,
        total: price * item.quantity,
        status: "PENDING",
      });
    }

    const calcShipping = calcSubtotal >= 499 ? 0 : 49;
    const calcTax = Math.round(calcSubtotal * 0.05);
    const calcTotal = calcSubtotal + calcShipping + calcTax;

    // Resolve address (can be an address _id string or a full object)
    let shippingAddr: any = shippingAddress;
    if (typeof shippingAddress === "string") {
      const userDoc = await User.findById(req.user._id);
      const found = userDoc?.addresses?.find(
        (a: any) => a._id?.toString() === shippingAddress,
      );
      if (found)
        shippingAddr = {
          street: found.street,
          city: found.city,
          state: found.state,
          pincode: found.pincode,
          country: found.country || "India",
          phone: userDoc?.phone || "",
        };
    }
    if (!shippingAddr.phone)
      shippingAddr.phone = req.user.phone || "9999999999";

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      subtotal: Number(subtotal) || calcSubtotal,
      shippingCharge:
        Number(shippingCharge) !== undefined
          ? Number(shippingCharge)
          : calcShipping,
      tax: Number(tax) || calcTax,
      total: Number(total) || calcTotal,
      paymentMethod:
        paymentMethod === "razorpay" ? "Credit Card" : paymentMethod,
      paymentStatus: paymentMethod === "COD" ? "PENDING" : "PENDING",
      shippingAddress: shippingAddr,
      billingAddress: billingAddress || shippingAddr,
      status: "PENDING",
      notes,
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    // Decrement stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, soldCount: item.quantity },
      });
    }

    // Clear cart
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [], coupon: undefined, discount: 0 },
    );

    // Notify sellers
    const storeIds = [
      ...new Set<string>(
        orderItems.map((i) => i.store?.toString()).filter(Boolean),
      ),
    ];
    for (const storeId of storeIds) {
      const store = await Store.findById(storeId).populate("owner");
      if (store?.owner) {
        await createNotification(
          (store.owner as any)._id?.toString(),
          "🛒 New Order Received",
          `Order #${order.orderNumber} received`,
          "order",
          { orderId: order._id },
        ).catch(() => {});
      }
    }

    // Notify buyer
    await createNotification(
      req.user._id.toString(),
      "✅ Order Placed",
      `Order #${order.orderNumber} placed. Total ₹${calcTotal}`,
      "order",
      { orderId: order._id },
    ).catch(() => {});

    await logActivity(
      req.user._id.toString(),
      "ORDER_CREATE",
      `Order #${order.orderNumber} placed (₹${calcTotal})`,
      "success",
      "Order",
      order._id.toString(),
    ).catch(() => {});

    // Populate for response
    const populated = await Order.findById(order._id)
      .populate("items.product", "name images slug price")
      .populate("items.store", "name slug");

    // Always return a flat object with _id at top level so frontend can use res.data.data._id
    const orderObj = populated?.toObject() || order.toObject();
    sendSuccess(res, orderObj, "Order placed successfully", 201);
  } catch (error: any) {
    console.error("[Order] createOrder error:", error);
    sendError(res, error.message || "Failed to create order", 500);
  }
};

export const getMyOrders = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const query: any = { user: req.user._id };
    if (status) query.status = status;
    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("items.product", "name images price slug")
        .populate("items.store", "name slug"),
      Order.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { orders, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (e: any) {
    sendError(res, e.message, 500);
  }
};

export const getOrderById = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email phone")
      .populate("items.product", "name images price slug comparePrice")
      .populate("items.store", "name slug logo");

    if (!order) {
      sendError(res, "Order not found", 404);
      return;
    }

    // Authorization: owner, admin, or relevant seller
    const userId = req.user._id.toString();
    const isOwner =
      (order.user as any)?._id?.toString() === userId ||
      order.user?.toString() === userId;
    const isAdmin = ["ADMIN", "SUPER_ADMIN"].includes(req.user.role);

    if (!isOwner && !isAdmin) {
      const store = await Store.findOne({ owner: req.user._id });
      const isSeller = order.items.some(
        (i: any) => i.store?.toString() === store?._id?.toString(),
      );
      if (!isSeller) {
        sendError(res, "Not authorized to view this order", 403);
        return;
      }
    }

    sendSuccess(res, order);
  } catch (e: any) {
    sendError(res, e.message, 500);
  }
};

export const getSellerOrders = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found", 404);
      return;
    }
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const query: any = { "items.store": store._id };
    if (status) query.status = status;
    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("user", "name email phone")
        .populate("items.product", "name images"),
      Order.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { orders, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (e: any) {
    sendError(res, e.message, 500);
  }
};

export const getAllOrders = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { status } = req.query;
    const query: any = {};
    if (status) query.status = status;
    const [orders, total] = await Promise.all([
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("user", "name email phone")
        .populate("items.product", "name")
        .populate("items.store", "name"),
      Order.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { orders, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (e: any) {
    sendError(res, e.message, 500);
  }
};

export const updateOrderStatus = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { status, message, trackingNumber, trackingProvider } = req.body;
    if (!status) {
      sendError(res, "status is required");
      return;
    }

    const order = await Order.findById(req.params.id).populate("user");
    if (!order) {
      sendError(res, "Order not found", 404);
      return;
    }

    if (req.user.role === "SELLER") {
      const store = await Store.findOne({ owner: req.user._id });
      const hasItem = order.items.some(
        (i: any) => i.store?.toString() === store?._id?.toString(),
      );
      if (!hasItem) {
        sendError(res, "Not authorized to update this order", 403);
        return;
      }
    }

    // Update order status
    order.status = status;

    if (status === "DELIVERED") {
      // Use deliveryDate instead of deliveredAt (matches model)
      order.deliveryDate = new Date();
      order.paymentStatus = "PAID";

      // Credit seller wallets
      const storeIds = [
        ...new Set<string>(
          order.items.map((i: any) => i.store?.toString()).filter(Boolean),
        ),
      ];
      for (const storeId of storeIds) {
        const store = await Store.findById(storeId);
        if (store) {
          const storeItems = order.items.filter(
            (i: any) => i.store?.toString() === storeId,
          );
          const revenue = storeItems.reduce(
            (s: number, i: any) => s + i.price * i.quantity,
            0,
          );
          const commission = Math.round(
            revenue * ((store.commissionRate || 10) / 100),
          );
          const payout = revenue - commission;

          await Wallet.findOneAndUpdate(
            { user: store.owner },
            {
              $inc: { balance: payout, totalEarned: payout },
              $push: {
                transactions: {
                  type: "CREDIT",
                  amount: payout,
                  description: `Payout for Order #${order.orderNumber} (after ${store.commissionRate}% commission)`,
                  reference: order._id.toString(),
                  status: "COMPLETED",
                },
              },
            },
            { upsert: true },
          );
          await Store.findByIdAndUpdate(storeId, { $inc: { totalSales: 1 } });
        }
      }
    }

    if (status === "SHIPPED" && trackingNumber) {
      // Initialize trackingDetails if not exists
      if (!order.trackingDetails) {
        order.trackingDetails = {} as any;
      }
      order.trackingDetails.trackingNumber = trackingNumber;
      order.trackingDetails.provider = trackingProvider || "Unknown";

      if (!order.trackingDetails.updates) {
        order.trackingDetails.updates = [];
      }
      order.trackingDetails.updates.push({
        status: "SHIPPED",
        timestamp: new Date(),
        description: "Package shipped",
        location: "", // Add empty location to match schema
      });
    }

    if (status === "CANCELLED") {
      // Use cancellationReason and cancelledAt (matches model)
      order.cancellationReason = message || "Admin/Seller action";
      order.cancelledAt = new Date();

      // Restock
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
    }

    await order.save();

    // Notify buyer
    const msgs: Record<string, string> = {
      CONFIRMED: "✅ Your order is confirmed!",
      PROCESSING: "🔄 Your order is being packed.",
      SHIPPED: "🚚 Your order is on the way!",
      DELIVERED: "🎉 Your order has been delivered!",
      CANCELLED: "❌ Your order was cancelled.",
    };
    const userId =
      (order.user as any)?._id?.toString() || order.user?.toString();
    if (msgs[status] && userId) {
      await createNotification(
        userId,
        `Order ${status}`,
        msgs[status],
        "order",
      ).catch(() => {});
    }

    await logActivity(
      req.user._id.toString(),
      "ORDER_STATUS_UPDATE",
      `Order #${order.orderNumber} → ${status}`,
      "info",
      "Order",
      order._id.toString(),
    ).catch(() => {});

    sendSuccess(res, order, `Order marked as ${status}`);
  } catch (e: any) {
    console.error("[Order] updateOrderStatus error:", e);
    sendError(res, e.message, 500);
  }
};

export const cancelOrder = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const { reason } = req.body;
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!order) {
      sendError(res, "Order not found", 404);
      return;
    }
    if (["DELIVERED", "CANCELLED", "SHIPPED"].includes(order.status)) {
      sendError(res, `Cannot cancel a ${order.status.toLowerCase()} order`);
      return;
    }

    order.status = "CANCELLED";
    // Use cancellationReason and cancelledAt (matches model)
    order.cancellationReason = reason || "Cancelled by customer";
    order.cancelledAt = new Date();
    await order.save();

    // Restock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    await createNotification(
      req.user._id.toString(),
      "Order Cancelled",
      `Order #${order.orderNumber} cancelled`,
      "order",
    ).catch(() => {});

    sendSuccess(res, order, "Order cancelled");
  } catch (e: any) {
    sendError(res, e.message, 500);
  }
};
