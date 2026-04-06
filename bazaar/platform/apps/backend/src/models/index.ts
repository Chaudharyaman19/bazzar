import dotenv from "dotenv";
dotenv.config();

import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  phone?: string;
  avatar?: string;
  role: "SUPER_ADMIN" | "ADMIN" | "SELLER" | "CUSTOMER";
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isTwoFactorEnabled: boolean;
  isActive: boolean;
  addresses: IAddress[];
  businessDetails?: {
    businessName?: string;
    gstin?: string;
    pan?: string;
    address?: {
      street: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  refreshToken?: string;
  otp?: string;
  otpExpiry?: Date;
  passwordResetToken?: string;
  passwordResetExpiry?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

interface IAddress {
  _id?: mongoose.Types.ObjectId;
  label: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

const addressSchema = new Schema<IAddress>({
  label: { type: String, default: "HOME" },
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  pincode: { type: String, required: true },
  country: { type: String, default: "India" },
  isDefault: { type: Boolean, default: false },
});

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    phone: { type: String, trim: true },
    avatar: { type: String },
    role: {
      type: String,
      enum: ["SUPER_ADMIN", "ADMIN", "SELLER", "CUSTOMER"],
      default: "CUSTOMER",
    },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isTwoFactorEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    addresses: [addressSchema],
    businessDetails: {
      businessName: String,
      gstin: String,
      pan: String,
      address: {
        street: String,
        city: String,
        state: String,
        pincode: String,
      },
    },
    refreshToken: { type: String, select: false },
    otp: { type: String, select: false },
    otpExpiry: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpiry: { type: Date, select: false },
  },
  { timestamps: true },
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (
  candidate: string,
): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

export const User = mongoose.model<IUser>("User", userSchema);

// ─── Category ──────────────────────────────────────────────
export interface ICategory extends Document {
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  bannerImage?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  parent?: mongoose.Types.ObjectId;
  isActive: boolean;
  sortOrder: number;
  subcategories?: Array<{ name: string; slug: string }>;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    icon: { type: String },
    image: { type: String },
    bannerImage: { type: String },
    description: { type: String },
    metaTitle: { type: String },
    metaDescription: { type: String },
    parent: { type: Schema.Types.ObjectId, ref: "Category" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    subcategories: [
      {
        name: String,
        slug: String,
      },
    ],
  },
  { timestamps: true },
);

export const Category = mongoose.model<ICategory>("Category", categorySchema);

// ─── Store ─────────────────────────────────────────────────
export interface IStore extends Document {
  name: string;
  slug: string;
  description: string;
  logo?: string;
  banner?: string;
  owner: mongoose.Types.ObjectId;
  status: "PENDING" | "APPROVED" | "SUSPENDED" | "REJECTED";
  rating: number;
  totalReviews: number;
  totalSales: number;
  commissionRate: number;
  bankDetails?: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    accountType?: string;
  };
  returnPolicy?: string;
  shippingPolicy?: string;
  establishedYear?: number;
  categories?: mongoose.Types.ObjectId[];
}

const storeSchema = new Schema<IStore>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: "" },
    logo: { type: String },
    banner: { type: String },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "SUSPENDED", "REJECTED"],
      default: "PENDING",
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 10 },
    bankDetails: {
      accountName: String,
      accountNumber: String,
      ifscCode: String,
      bankName: String,
      accountType: String,
    },
    returnPolicy: String,
    shippingPolicy: String,
    establishedYear: Number,
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
  },
  { timestamps: true },
);

storeSchema.index({ owner: 1 });
storeSchema.index({ status: 1 });
storeSchema.index({ slug: 1 });

export const Store = mongoose.model<IStore>("Store", storeSchema);

// ─── Product ───────────────────────────────────────────────
export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  images: string[];
  videos?: string[];
  price: number;
  comparePrice?: number;
  costPrice?: number;
  sku: string;
  barcode?: string;
  stock: number;
  category: mongoose.Types.ObjectId;
  subcategory?: string;
  store: mongoose.Types.ObjectId;
  brand?: string;
  tags: string[];
  attributes: { name: string; value: string }[];
  variants: any[];
  rating: number;
  totalReviews: number;
  status: "DRAFT" | "ACTIVE" | "INACTIVE" | "OUT_OF_STOCK";
  isFeatured: boolean;
  isBestSeller?: boolean;
  soldCount: number;
  viewCount: number;
  weight?: number;
  dimensions?: { length: number; width: number; height: number };
  warranty?: string;
  returnPolicy?: string;
  shippingClass?: string;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, default: "" },
    shortDescription: { type: String, default: "" },
    images: [{ type: String }],
    videos: [{ type: String }],
    price: { type: Number, required: true, min: 0 },
    comparePrice: { type: Number, min: 0 },
    costPrice: { type: Number, min: 0 },
    sku: { type: String, default: "" },
    barcode: { type: String },
    stock: { type: Number, required: true, min: 0, default: 0 },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    subcategory: { type: String },
    store: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    brand: { type: String },
    tags: [{ type: String }],
    attributes: [{ name: String, value: String }],
    variants: [{ type: Schema.Types.Mixed }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "INACTIVE", "OUT_OF_STOCK"],
      default: "ACTIVE",
    },
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    soldCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    weight: { type: Number },
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
    },
    warranty: { type: String },
    returnPolicy: { type: String },
    shippingClass: { type: String },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text", tags: "text" });
productSchema.index({ store: 1, status: 1 });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ isFeatured: 1 });

export const Product = mongoose.model<IProduct>("Product", productSchema);

// ─── Order ─────────────────────────────────────────────────
export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  name: string;
  sku: string;
  quantity: number;
  price: number;
  total: number;
  store: mongoose.Types.ObjectId;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "RETURNED";
  returnRequest?: {
    requested: boolean;
    reason?: string;
    status?: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";
    requestedAt?: Date;
  };
}

export interface IOrder extends Document {
  orderNumber: string;
  user: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  shippingCharge: number;
  tax: number;
  discount?: number;
  coupon?: mongoose.Types.ObjectId;
  total: number;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "REFUNDED";
  paymentMethod:
    | "UPI"
    | "Credit Card"
    | "Debit Card"
    | "Net Banking"
    | "COD"
    | "EMI"
    | "Wallet";
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  paymentDetails?: {
    transactionId?: string;
    paidAt?: Date;
    refundId?: string;
    refundedAt?: Date;
  };
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    phone: string;
    landmark?: string;
  };
  billingAddress: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  deliveryDate?: Date;
  estimatedDelivery?: Date;
  trackingDetails?: {
    provider?: string;
    trackingNumber?: string;
    trackingUrl?: string;
    updates?: Array<{
      status: string;
      location?: string;
      timestamp: Date;
      description?: string;
    }>;
  };
  cancellationReason?: string;
  cancelledAt?: Date;
  refundAmount?: number;
  refundedAt?: Date;
  notes?: string;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  name: String,
  sku: String,
  quantity: { type: Number, required: true, min: 1 },
  price: Number,
  total: Number,
  store: { type: Schema.Types.ObjectId, ref: "Store", required: true },
  status: {
    type: String,
    enum: [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "RETURNED",
    ],
    default: "PENDING",
  },
  returnRequest: {
    requested: { type: Boolean, default: false },
    reason: String,
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "COMPLETED"],
    },
    requestedAt: Date,
  },
});

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    coupon: { type: Schema.Types.ObjectId, ref: "Coupon" },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        "PENDING",
        "CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUNDED",
      ],
      default: "PENDING",
    },
    paymentMethod: {
      type: String,
      enum: [
        "UPI",
        "Credit Card",
        "Debit Card",
        "Net Banking",
        "COD",
        "EMI",
        "Wallet",
      ],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING",
    },
    paymentDetails: {
      transactionId: String,
      paidAt: Date,
      refundId: String,
      refundedAt: Date,
    },
    shippingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, required: true },
      phone: { type: String, required: true },
      landmark: String,
    },
    billingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, required: true },
    },
    deliveryDate: Date,
    estimatedDelivery: Date,
    trackingDetails: {
      provider: String,
      trackingNumber: String,
      trackingUrl: String,
      updates: [
        {
          status: String,
          location: String,
          timestamp: Date,
          description: String,
        },
      ],
    },
    cancellationReason: String,
    cancelledAt: Date,
    refundAmount: Number,
    refundedAt: Date,
    notes: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Generate order number before saving
orderSchema.pre("save", function (next) {
  if (!this.orderNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0");
    this.orderNumber = `ORD-${year}${month}${day}-${random}`;
  }
  next();
});

orderSchema.index({ orderNumber: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ "items.store": 1 });
orderSchema.index({ createdAt: -1 });

export const Order = mongoose.model<IOrder>("Order", orderSchema);

// ─── Cart ──────────────────────────────────────────────────
const cartSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: "Product" },
        store: { type: Schema.Types.ObjectId, ref: "Store" },
        quantity: { type: Number, default: 1 },
        price: Number,
        selectedVariant: String,
      },
    ],
    coupon: String,
    discount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Cart = mongoose.model("Cart", cartSchema);

// ─── Review ────────────────────────────────────────────────
export interface IReview extends Document {
  product: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  store?: mongoose.Types.ObjectId;
  rating: number;
  title?: string;
  content: string;
  images?: string[];
  videos?: string[];
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  notHelpfulCount: number;
  reported: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED" | "FLAGGED";
  adminResponse?: {
    comment: string;
    respondedBy: mongoose.Types.ObjectId;
    respondedAt: Date;
  };
  helpfulUsers?: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    store: { type: Schema.Types.ObjectId, ref: "Store" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100 },
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    images: [{ type: String }],
    videos: [{ type: String }],
    isVerifiedPurchase: { type: Boolean, default: false },
    helpfulCount: { type: Number, default: 0 },
    notHelpfulCount: { type: Number, default: 0 },
    reported: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "FLAGGED"],
      default: "APPROVED",
    },
    adminResponse: {
      comment: String,
      respondedBy: { type: Schema.Types.ObjectId, ref: "User" },
      respondedAt: Date,
    },
    helpfulUsers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true });
reviewSchema.index({ product: 1, rating: -1 });
reviewSchema.index({ createdAt: -1 });
reviewSchema.index({ helpfulCount: -1 });

export const Review = mongoose.model<IReview>("Review", reviewSchema);

// ─── Wishlist ──────────────────────────────────────────────
const wishlistSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true },
);

export const Wishlist = mongoose.model("Wishlist", wishlistSchema);

// ─── Wallet ────────────────────────────────────────────────
export interface IWallet extends Document {
  user: mongoose.Types.ObjectId;
  balance: number;
  totalEarned: number;
  totalWithdrawn: number;
  pendingWithdrawal: number;
  loyaltyPoints: number;
  transactions: Array<{
    type: "CREDIT" | "DEBIT";
    amount: number;
    description: string;
    reference?: string;
    status: "PENDING" | "COMPLETED" | "FAILED";
    createdAt: Date;
  }>;
  bankDetails?: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
  };
}

const walletSchema = new Schema<IWallet>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    balance: { type: Number, default: 0 },
    totalEarned: { type: Number, default: 0 },
    totalWithdrawn: { type: Number, default: 0 },
    pendingWithdrawal: { type: Number, default: 0 },
    loyaltyPoints: { type: Number, default: 0 },
    transactions: [
      {
        type: { type: String, enum: ["CREDIT", "DEBIT"] },
        amount: Number,
        description: String,
        reference: String,
        status: {
          type: String,
          enum: ["PENDING", "COMPLETED", "FAILED"],
          default: "COMPLETED",
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    bankDetails: {
      accountName: String,
      accountNumber: String,
      ifscCode: String,
      bankName: String,
    },
  },
  { timestamps: true },
);

export const Wallet = mongoose.model<IWallet>("Wallet", walletSchema);

// ─── Notification ──────────────────────────────────────────
const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: {
      type: String,
      enum: ["order", "payment", "message", "promotion", "system"],
      default: "system",
    },
    data: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

export const Notification = mongoose.model("Notification", notificationSchema);

// ─── Activity Log ──────────────────────────────────────────
const activityLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true },
    entity: String,
    entityId: String,
    description: { type: String, required: true },
    metadata: Schema.Types.Mixed,
    ipAddress: String,
    level: {
      type: String,
      enum: ["info", "warning", "error", "success"],
      default: "info",
    },
  },
  { timestamps: true },
);

activityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);

// ─── Coupon ────────────────────────────────────────────────
export interface ICoupon extends Document {
  code: string;
  description: string;
  discountType: "PERCENTAGE" | "FIXED" | "FREE_SHIPPING";
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  perUserLimit?: number;
  applicableCategories?: mongoose.Types.ObjectId[];
  applicableProducts?: mongoose.Types.ObjectId[];
  applicableStores?: mongoose.Types.ObjectId[];
  excludedCategories?: mongoose.Types.ObjectId[];
  excludedProducts?: mongoose.Types.ObjectId[];
  firstTimeOnly: boolean;
  userSpecific?: mongoose.Types.ObjectId[];
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String, required: true },
    discountType: {
      type: String,
      enum: ["PERCENTAGE", "FIXED", "FREE_SHIPPING"],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 1 },
    applicableCategories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    applicableProducts: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    applicableStores: [{ type: Schema.Types.ObjectId, ref: "Store" }],
    excludedCategories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    excludedProducts: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    firstTimeOnly: { type: Boolean, default: false },
    userSpecific: [{ type: Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

couponSchema.index({ code: 1 });
couponSchema.index({ isActive: 1, startDate: 1, endDate: 1 });
couponSchema.index({ applicableCategories: 1 });
couponSchema.index({ applicableProducts: 1 });

export const Coupon = mongoose.model<ICoupon>("Coupon", couponSchema);

// ─── Booking ───────────────────────────────────────────────
const bookingSchema = new Schema(
  {
    bookingNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    store: { type: Schema.Types.ObjectId, ref: "Store", required: true },
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    serviceType: { type: String, required: true },
    scheduledDate: { type: Date, required: true },
    scheduledTime: { type: String, required: true },
    duration: { type: Number, default: 60 },
    status: {
      type: String,
      enum: ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"],
      default: "PENDING",
    },
    notes: String,
    customerNotes: String,
    amount: { type: Number, required: true },
    isPaid: { type: Boolean, default: false },
    statusHistory: [{ status: String, timestamp: Date, message: String }],
  },
  { timestamps: true },
);

bookingSchema.index({ user: 1 });
bookingSchema.index({ store: 1 });

export const Booking = mongoose.model("Booking", bookingSchema);

// ─── Conversation / Chat ───────────────────────────────────
const messageSchema = new Schema(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    type: { type: String, enum: ["text", "image", "file"], default: "text" },
    fileUrl: String,
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

export const Message = mongoose.model("Message", messageSchema);

const conversationSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    product: { type: Schema.Types.ObjectId, ref: "Product" },
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    unreadCount: { type: Map, of: Number, default: {} },
  },
  { timestamps: true },
);

export const Conversation = mongoose.model("Conversation", conversationSchema);

// ─── Banner ────────────────────────────────────────────────
export interface IBanner extends Document {
  title: string;
  subtitle?: string;
  description?: string;
  image: string;
  link?: string;
  position:
    | "HOME_TOP"
    | "HOME_MIDDLE"
    | "HOME_BOTTOM"
    | "CATEGORY_TOP"
    | "PRODUCT_PAGE"
    | "SIDEBAR";
  isActive: boolean;
  startDate?: Date;
  endDate?: Date;
  sortOrder: number;
  buttonText?: string;
  backgroundColor?: string;
  textColor?: string;
  targetAudience?: {
    category?: mongoose.Types.ObjectId;
    product?: mongoose.Types.ObjectId;
    store?: mongoose.Types.ObjectId;
  };
  clicks: number;
  views: number;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true },
    description: { type: String, trim: true },
    image: { type: String, required: true },
    link: { type: String, trim: true },
    position: {
      type: String,
      enum: [
        "HOME_TOP",
        "HOME_MIDDLE",
        "HOME_BOTTOM",
        "CATEGORY_TOP",
        "PRODUCT_PAGE",
        "SIDEBAR",
      ],
      default: "HOME_TOP",
    },
    isActive: { type: Boolean, default: true },
    startDate: { type: Date },
    endDate: { type: Date },
    sortOrder: { type: Number, default: 0 },
    buttonText: { type: String, trim: true },
    backgroundColor: { type: String, default: "#ffffff" },
    textColor: { type: String, default: "#000000" },
    targetAudience: {
      category: { type: Schema.Types.ObjectId, ref: "Category" },
      product: { type: Schema.Types.ObjectId, ref: "Product" },
      store: { type: Schema.Types.ObjectId, ref: "Store" },
    },
    clicks: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

bannerSchema.index({ position: 1, isActive: 1, sortOrder: -1 });
bannerSchema.index({ startDate: 1, endDate: 1 });

export const Banner = mongoose.model<IBanner>("Banner", bannerSchema);

// ─── Platform Config ───────────────────────────────────────
export interface IPlatformConfig extends Document {
  platformName: string;
  platformFee: number;
  defaultCommission: number;
  razorpayKeyId?: string;
  supportEmail: string;
  supportPhone?: string;
  maintenanceMode: boolean;
  minWithdrawal: number;
  maxWithdrawal: number;
  deliveryCharge: {
    standard: number;
    express: number;
    sameDay: number;
  };
  freeDeliveryAbove: number;
  allowNewRegistrations: boolean;
  allowNewSellers: boolean;
  returnPolicy?: string;
  warrantyPeriod?: number;
  maxDeliveryDays?: number;
  minOrderAmount?: number;
  gstRate?: number;
  paymentMethods?: string[];
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    youtube?: string;
  };
  seoSettings?: {
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string[];
  };
}

const platformConfigSchema = new Schema<IPlatformConfig>(
  {
    platformName: { type: String, default: "Bazaar" },
    platformFee: { type: Number, default: 2.5 },
    defaultCommission: { type: Number, default: 10 },
    razorpayKeyId: { type: String, default: "" },
    supportEmail: { type: String, default: "support@bazaar.in" },
    supportPhone: { type: String },
    maintenanceMode: { type: Boolean, default: false },
    minWithdrawal: { type: Number, default: 500 },
    maxWithdrawal: { type: Number, default: 100000 },
    deliveryCharge: {
      standard: { type: Number, default: 49 },
      express: { type: Number, default: 99 },
      sameDay: { type: Number, default: 149 },
    },
    freeDeliveryAbove: { type: Number, default: 499 },
    allowNewRegistrations: { type: Boolean, default: true },
    allowNewSellers: { type: Boolean, default: true },
    returnPolicy: { type: String },
    warrantyPeriod: { type: Number },
    maxDeliveryDays: { type: Number, default: 7 },
    minOrderAmount: { type: Number, default: 99 },
    gstRate: { type: Number, default: 18 },
    paymentMethods: [{ type: String }],
    socialLinks: {
      facebook: String,
      instagram: String,
      twitter: String,
      youtube: String,
    },
    seoSettings: {
      metaTitle: String,
      metaDescription: String,
      metaKeywords: [String],
    },
  },
  { timestamps: true },
);

export const PlatformConfig = mongoose.model<IPlatformConfig>(
  "PlatformConfig",
  platformConfigSchema,
);
