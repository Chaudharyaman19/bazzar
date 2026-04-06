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

// ============================================================================
// SEED FUNCTION
// ============================================================================

const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/bazaar";

// Helper function to generate random dates within last 6 months
function randomDate(start: Date, end: Date) {
  return new Date(
    start.getTime() + Math.random() * (end.getTime() - start.getTime()),
  );
}

// Helper to get random element from array
function randomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Store.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Review.deleteMany({}),
      Coupon.deleteMany({}),
      Banner.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
      Booking.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Wallet.deleteMany({}),
      PlatformConfig.deleteMany({}),
    ]);
    console.log("🗑️  Cleared existing data\n");

    // Platform Config
    await PlatformConfig.create({
      platformName: "Bazaar - India's Largest Marketplace",
      platformFee: 2.5,
      defaultCommission: 12,
      supportEmail: "support@bazaar.in",
      supportPhone: "+91 1800-123-4567",
      deliveryCharge: {
        standard: 49,
        express: 99,
        sameDay: 149,
      },
      freeDeliveryAbove: 499,
      returnPolicy: "30-day easy returns, no questions asked",
      warrantyPeriod: 12,
      maxDeliveryDays: 7,
      minOrderAmount: 99,
      gstRate: 18,
      paymentMethods: [
        "UPI",
        "Credit Card",
        "Debit Card",
        "Net Banking",
        "COD",
        "EMI",
      ],
      socialLinks: {
        facebook: "https://facebook.com/bazaar",
        instagram: "https://instagram.com/bazaar",
        twitter: "https://twitter.com/bazaar",
        youtube: "https://youtube.com/bazaar",
      },
      seoSettings: {
        metaTitle: "Bazaar - Online Shopping India",
        metaDescription:
          "Shop online for Electronics, Fashion, Home & more at best prices",
        metaKeywords: ["online shopping", "electronics", "fashion", "india"],
      },
    });
    console.log("⚙️  Platform configuration created\n");

    // Categories with comprehensive structure
    const categoriesData = [
      {
        name: "Electronics",
        slug: "electronics",
        icon: "💻",
        sortOrder: 1,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=1200&q=80",
        description: "Latest gadgets, smartphones, laptops, and accessories",
        metaTitle:
          "Electronics Store Online - Buy Smartphones, Laptops & Accessories",
        metaDescription: "Shop for electronics online at best prices",
        subcategories: [
          { name: "Mobiles", slug: "mobiles" },
          { name: "Laptops", slug: "laptops" },
          { name: "Tablets", slug: "tablets" },
          { name: "Audio", slug: "audio" },
          { name: "Cameras", slug: "cameras" },
          { name: "Gaming", slug: "gaming" },
          { name: "Wearables", slug: "wearables" },
          { name: "Accessories", slug: "accessories" },
        ],
      },
      {
        name: "Fashion",
        slug: "fashion",
        icon: "👗",
        sortOrder: 2,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200&q=80",
        description:
          "Trendy clothing, footwear, and accessories for men, women & kids",
        metaTitle: "Fashion Store - Buy Clothes, Shoes & Accessories Online",
        metaDescription: "Shop latest fashion trends for men, women & kids",
        subcategories: [
          { name: "Men's Clothing", slug: "mens-clothing" },
          { name: "Women's Clothing", slug: "womens-clothing" },
          { name: "Kids' Clothing", slug: "kids-clothing" },
          { name: "Footwear", slug: "footwear" },
          { name: "Watches", slug: "watches" },
          { name: "Jewelry", slug: "jewelry" },
          { name: "Bags & Luggage", slug: "bags-luggage" },
          { name: "Accessories", slug: "fashion-accessories" },
        ],
      },
      {
        name: "Home & Living",
        slug: "home-living",
        icon: "🏠",
        sortOrder: 3,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=1200&q=80",
        description:
          "Furniture, decor, kitchenware, and home improvement products",
        subcategories: [
          { name: "Furniture", slug: "furniture" },
          { name: "Home Decor", slug: "home-decor" },
          { name: "Kitchen & Dining", slug: "kitchen-dining" },
          { name: "Bed & Bath", slug: "bed-bath" },
          { name: "Tools & Hardware", slug: "tools-hardware" },
          { name: "Gardening", slug: "gardening" },
          { name: "Lighting", slug: "lighting" },
          { name: "Storage & Organization", slug: "storage-organization" },
        ],
      },
      {
        name: "Books & Media",
        slug: "books-media",
        icon: "📚",
        sortOrder: 4,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=1200&q=80",
        description: "Books, e-books, music, movies, and games",
        subcategories: [
          { name: "Books", slug: "books" },
          { name: "E-Books", slug: "ebooks" },
          { name: "Music", slug: "music" },
          { name: "Movies & TV", slug: "movies-tv" },
          { name: "Video Games", slug: "video-games" },
          { name: "Magazines", slug: "magazines" },
        ],
      },
      {
        name: "Sports & Fitness",
        slug: "sports-fitness",
        icon: "⚽",
        sortOrder: 5,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=1200&q=80",
        description: "Sports equipment, gym accessories, and fitness gear",
        subcategories: [
          { name: "Gym Equipment", slug: "gym-equipment" },
          { name: "Sports Wear", slug: "sports-wear" },
          { name: "Outdoor Sports", slug: "outdoor-sports" },
          { name: "Fitness Trackers", slug: "fitness-trackers" },
          { name: "Yoga", slug: "yoga" },
          { name: "Cycling", slug: "cycling" },
        ],
      },
      {
        name: "Beauty & Health",
        slug: "beauty-health",
        icon: "💄",
        sortOrder: 6,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=1200&q=80",
        description:
          "Cosmetics, skincare, healthcare, and personal care products",
        subcategories: [
          { name: "Makeup", slug: "makeup" },
          { name: "Skincare", slug: "skincare" },
          { name: "Hair Care", slug: "hair-care" },
          { name: "Fragrances", slug: "fragrances" },
          { name: "Personal Care", slug: "personal-care" },
          { name: "Healthcare", slug: "healthcare" },
        ],
      },
      {
        name: "Toys & Baby",
        slug: "toys-baby",
        icon: "🧸",
        sortOrder: 7,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1558877385-81a1c7e67d72?w=1200&q=80",
        description: "Toys, baby care products, and kids essentials",
        subcategories: [
          { name: "Toys", slug: "toys" },
          { name: "Baby Care", slug: "baby-care" },
          { name: "Diapering", slug: "diapering" },
          { name: "Feeding", slug: "feeding" },
          { name: "Nursery", slug: "nursery" },
          { name: "Kids Furniture", slug: "kids-furniture" },
        ],
      },
      {
        name: "Automotive",
        slug: "automotive",
        icon: "🚗",
        sortOrder: 8,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=1200&q=80",
        description: "Car accessories, spare parts, and maintenance products",
        subcategories: [
          { name: "Car Electronics", slug: "car-electronics" },
          { name: "Car Care", slug: "car-care" },
          { name: "Spare Parts", slug: "spare-parts" },
          { name: "Tools", slug: "automotive-tools" },
          { name: "Motorcycle", slug: "motorcycle" },
        ],
      },
      {
        name: "Grocery & Gourmet",
        slug: "grocery-gourmet",
        icon: "🛒",
        sortOrder: 9,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80",
        description: "Daily essentials, organic foods, and gourmet products",
        subcategories: [
          { name: "Staples", slug: "staples" },
          { name: "Snacks", slug: "snacks" },
          { name: "Beverages", slug: "beverages" },
          { name: "Organic", slug: "organic" },
          { name: "Imported", slug: "imported" },
          { name: "Household", slug: "household" },
        ],
      },
      {
        name: "Pet Supplies",
        slug: "pet-supplies",
        icon: "🐕",
        sortOrder: 10,
        isActive: true,
        bannerImage:
          "https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=1200&q=80",
        description: "Food, toys, and accessories for your furry friends",
        subcategories: [
          { name: "Dog Food", slug: "dog-food" },
          { name: "Cat Food", slug: "cat-food" },
          { name: "Pet Toys", slug: "pet-toys" },
          { name: "Pet Accessories", slug: "pet-accessories" },
          { name: "Pet Health", slug: "pet-health" },
        ],
      },
    ];

    const createdCategories = await Category.insertMany(categoriesData);
    console.log(`📁 ${createdCategories.length} main categories created`);

    // Create multiple sellers with stores
    const sellersData = [
      {
        name: "TechVista Electronics",
        email: "techvista@bazaar.in",
        password: "Tech@123",
        businessName: "TechVista Pvt Ltd",
        gstin: "27AAACV1234A1Z5",
        pan: "ABCDE1234F",
        phone: "+91 98765 43210",
        address: {
          street: "Unit 101, Tech Park",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560103",
        },
      },
      {
        name: "FashionHub Clothing",
        email: "fashionhub@bazaar.in",
        password: "Fashion@123",
        businessName: "FashionHub Retail",
        gstin: "07AAACF5678B2Z6",
        pan: "FGHIJ5678K",
        phone: "+91 98765 43211",
        address: {
          street: "Showroom 45, Fashion Street",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
        },
      },
      {
        name: "HomeCraft Decor",
        email: "homecraft@bazaar.in",
        password: "Home@123",
        businessName: "HomeCraft Solutions",
        gstin: "06AAACH9012C3Z7",
        pan: "KLMNO9012P",
        phone: "+91 98765 43212",
        address: {
          street: "Plot 78, Industrial Area",
          city: "Delhi",
          state: "Delhi",
          pincode: "110020",
        },
      },
      {
        name: "BookWorm Store",
        email: "bookworm@bazaar.in",
        password: "Books@123",
        businessName: "BookWorm Publications",
        gstin: "08AAACB3456D4Z8",
        pan: "PQRST3456U",
        phone: "+91 98765 43213",
        address: {
          street: "Shop 12, Book Market",
          city: "Kolkata",
          state: "West Bengal",
          pincode: "700001",
        },
      },
      {
        name: "SportzEdge",
        email: "sportzedge@bazaar.in",
        password: "Sports@123",
        businessName: "SportzEdge India",
        gstin: "09AAACS7890E5Z9",
        pan: "VWXYZ7890A",
        phone: "+91 98765 43214",
        address: {
          street: "Sports Complex, Phase 2",
          city: "Chennai",
          state: "Tamil Nadu",
          pincode: "600032",
        },
      },
      {
        name: "BeautyGlow Cosmetics",
        email: "beautyglow@bazaar.in",
        password: "Beauty@123",
        businessName: "BeautyGlow Pvt Ltd",
        gstin: "10AAACB1234F6Z1",
        pan: "BCDEF1234G",
        phone: "+91 98765 43215",
        address: {
          street: "Cosmo Plaza, MG Road",
          city: "Pune",
          state: "Maharashtra",
          pincode: "411001",
        },
      },
    ];

    const createdSellers = [];
    for (const sellerData of sellersData) {
      const user = await User.create({
        name: sellerData.name,
        email: sellerData.email,
        password: sellerData.password,
        role: "SELLER",
        isEmailVerified: true,
        isActive: true,
        phone: sellerData.phone,
        businessDetails: {
          businessName: sellerData.businessName,
          gstin: sellerData.gstin,
          pan: sellerData.pan,
          address: sellerData.address,
        },
      });

      // Create wallet for seller
      await Wallet.create({
        user: user._id,
        balance: Math.floor(Math.random() * 50000) + 10000,
        totalEarned: Math.floor(Math.random() * 200000) + 50000,
        pendingWithdrawal: Math.floor(Math.random() * 10000),
        loyaltyPoints: 0,
        transactions: [],
      });

      createdSellers.push(user);
      console.log(
        `👤 Seller created: ${sellerData.name} (${sellerData.email})`,
      );
    }

    // Create stores for sellers
    const storesData = [
      {
        name: "TechVista Electronics",
        slug: "techvista-electronics",
        description:
          "Your premier destination for cutting-edge electronics, smartphones, and gadgets. We offer genuine products with manufacturer warranty and best prices in India.",
        owner: createdSellers[0]._id,
        logo: "https://images.unsplash.com/photo-1592838064577-3c0b0a9c13d3?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=1200&q=80",
        status: "APPROVED",
        rating: 4.7,
        totalReviews: 1234,
        totalSales: 5678,
        commissionRate: 10,
        bankDetails: {
          accountName: "TechVista Pvt Ltd",
          accountNumber: "12345678901",
          ifscCode: "HDFC0001234",
          bankName: "HDFC Bank",
          accountType: "CURRENT",
        },
        returnPolicy: "7-day replacement, 1-year warranty on all products",
        shippingPolicy: "Free shipping on orders above ₹499",
        establishedYear: 2018,
        categories: [createdCategories[0]._id],
      },
      {
        name: "FashionHub Clothing",
        slug: "fashionhub-clothing",
        description:
          "Discover the latest fashion trends for men, women, and kids. From casual wear to formal attire, we have everything to make you look stylish.",
        owner: createdSellers[1]._id,
        logo: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=80",
        status: "APPROVED",
        rating: 4.5,
        totalReviews: 3456,
        totalSales: 12345,
        commissionRate: 12,
        bankDetails: {
          accountName: "FashionHub Retail",
          accountNumber: "23456789012",
          ifscCode: "ICICI0005678",
          bankName: "ICICI Bank",
          accountType: "CURRENT",
        },
        returnPolicy: "15-day easy returns, size exchange available",
        shippingPolicy: "Free shipping across India",
        establishedYear: 2019,
        categories: [createdCategories[1]._id],
      },
      {
        name: "HomeCraft Decor",
        slug: "homecraft-decor",
        description:
          "Transform your house into a home with our premium furniture, decor items, and kitchen essentials. Quality craftsmanship at affordable prices.",
        owner: createdSellers[2]._id,
        logo: "https://images.unsplash.com/photo-1484101403633-562f891dc89a?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=80",
        status: "APPROVED",
        rating: 4.6,
        totalReviews: 2345,
        totalSales: 4567,
        commissionRate: 11,
        bankDetails: {
          accountName: "HomeCraft Solutions",
          accountNumber: "34567890123",
          ifscCode: "AXIS0009012",
          bankName: "Axis Bank",
          accountType: "CURRENT",
        },
        returnPolicy: "30-day return policy on furniture",
        shippingPolicy: "Free assembly on select furniture items",
        establishedYear: 2017,
        categories: [createdCategories[2]._id],
      },
      {
        name: "BookWorm Store",
        slug: "bookworm-store",
        description:
          "India's largest online bookstore with millions of titles across genres. From bestsellers to academic books, we have it all.",
        owner: createdSellers[3]._id,
        logo: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=1200&q=80",
        status: "APPROVED",
        rating: 4.8,
        totalReviews: 5678,
        totalSales: 23456,
        commissionRate: 8,
        bankDetails: {
          accountName: "BookWorm Publications",
          accountNumber: "45678901234",
          ifscCode: "SBIN0003456",
          bankName: "State Bank of India",
          accountType: "CURRENT",
        },
        returnPolicy: "7-day return on damaged books",
        shippingPolicy: "Free shipping on orders above ₹299",
        establishedYear: 2015,
        categories: [createdCategories[3]._id],
      },
      {
        name: "SportzEdge",
        slug: "sportzedge",
        description:
          "Your one-stop shop for all sports and fitness needs. Premium quality equipment, sportswear, and accessories from top brands.",
        owner: createdSellers[4]._id,
        logo: "https://images.unsplash.com/photo-1517649763962-0c623066013b?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&q=80",
        status: "APPROVED",
        rating: 4.4,
        totalReviews: 1234,
        totalSales: 3456,
        commissionRate: 9,
        bankDetails: {
          accountName: "SportzEdge India",
          accountNumber: "56789012345",
          ifscCode: "KOTAK0007890",
          bankName: "Kotak Mahindra Bank",
          accountType: "CURRENT",
        },
        returnPolicy: "10-day return on unused items",
        shippingPolicy: "Express shipping available",
        establishedYear: 2020,
        categories: [createdCategories[4]._id],
      },
      {
        name: "BeautyGlow Cosmetics",
        slug: "beautyglow-cosmetics",
        description:
          "Premium beauty and wellness products from international and Indian brands. Skincare, makeup, and fragrances for every occasion.",
        owner: createdSellers[5]._id,
        logo: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=200&q=80",
        banner:
          "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1200&q=80",
        status: "APPROVED",
        rating: 4.5,
        totalReviews: 2345,
        totalSales: 6789,
        commissionRate: 10,
        bankDetails: {
          accountName: "BeautyGlow Pvt Ltd",
          accountNumber: "67890123456",
          ifscCode: "YESB0001234",
          bankName: "YES Bank",
          accountType: "CURRENT",
        },
        returnPolicy: "15-day return on unused products",
        shippingPolicy: "Free samples with every order",
        establishedYear: 2019,
        categories: [createdCategories[5]._id],
      },
    ];

    const createdStores = await Store.insertMany(storesData);
    console.log(`\n🏪 ${createdStores.length} stores created`);

    // Create multiple customers
    const customersData = [
      {
        name: "Rahul Sharma",
        email: "rahul.sharma@gmail.com",
        password: "Customer@123",
        phone: "+91 98765 43201",
        addresses: [
          {
            label: "HOME",
            street: "42, Green Park Extension",
            city: "New Delhi",
            state: "Delhi",
            pincode: "110016",
            country: "India",
            isDefault: true,
          },
          {
            label: "WORK",
            street: "Tower B, Cyber City",
            city: "Gurugram",
            state: "Haryana",
            pincode: "122002",
            country: "India",
            isDefault: false,
          },
        ],
      },
      {
        name: "Priya Patel",
        email: "priya.patel@yahoo.com",
        password: "Customer@123",
        phone: "+91 98765 43202",
        addresses: [
          {
            label: "HOME",
            street: "7, Juhu Tara Road",
            city: "Mumbai",
            state: "Maharashtra",
            pincode: "400049",
            country: "India",
            isDefault: true,
          },
        ],
      },
      {
        name: "Amit Kumar",
        email: "amit.kumar@rediffmail.com",
        password: "Customer@123",
        phone: "+91 98765 43203",
        addresses: [
          {
            label: "HOME",
            street: "201, Brigade Road",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560001",
            country: "India",
            isDefault: true,
          },
          {
            label: "OFFICE",
            street: "Embassy Tech Village",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560103",
            country: "India",
            isDefault: false,
          },
        ],
      },
      {
        name: "Sneha Reddy",
        email: "sneha.reddy@gmail.com",
        password: "Customer@123",
        phone: "+91 98765 43204",
        addresses: [
          {
            label: "HOME",
            street: "12, Banjara Hills",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500034",
            country: "India",
            isDefault: true,
          },
        ],
      },
      {
        name: "Vikram Singh",
        email: "vikram.singh@outlook.com",
        password: "Customer@123",
        phone: "+91 98765 43205",
        addresses: [
          {
            label: "HOME",
            street: "55, Park Street",
            city: "Kolkata",
            state: "West Bengal",
            pincode: "700016",
            country: "India",
            isDefault: true,
          },
        ],
      },
      {
        name: "Anjali Desai",
        email: "anjali.desai@gmail.com",
        password: "Customer@123",
        phone: "+91 98765 43206",
        addresses: [
          {
            label: "HOME",
            street: "301, FC Road",
            city: "Pune",
            state: "Maharashtra",
            pincode: "411004",
            country: "India",
            isDefault: true,
          },
        ],
      },
      {
        name: "Arjun Nair",
        email: "arjun.nair@hotmail.com",
        password: "Customer@123",
        phone: "+91 98765 43207",
        addresses: [
          {
            label: "HOME",
            street: "78, MG Road",
            city: "Chennai",
            state: "Tamil Nadu",
            pincode: "600032",
            country: "India",
            isDefault: true,
          },
        ],
      },
    ];

    const createdCustomers = [];
    for (const customerData of customersData) {
      const user = await User.create({
        name: customerData.name,
        email: customerData.email,
        password: customerData.password,
        role: "CUSTOMER",
        isEmailVerified: true,
        isActive: true,
        phone: customerData.phone,
        addresses: customerData.addresses,
      });

      // Create wallet for customer with loyalty points
      await Wallet.create({
        user: user._id,
        balance: Math.floor(Math.random() * 5000) + 500,
        totalEarned: Math.floor(Math.random() * 10000) + 1000,
        pendingWithdrawal: 0,
        loyaltyPoints: Math.floor(Math.random() * 1000),
        transactions: [],
      });

      createdCustomers.push(user);
    }
    console.log(`👥 ${createdCustomers.length} customers created`);

    // Create admin users
    const adminsData = [
      {
        name: "Super Admin",
        email: "superadmin@bazaar.in",
        password: "Super@123",
        role: "SUPER_ADMIN",
        phone: "+91 99999 00001",
      },
      {
        name: "Admin User",
        email: "admin@bazaar.in",
        password: "Admin@123",
        role: "ADMIN",
        phone: "+91 99999 00002",
      },
    ];

    for (const adminData of adminsData) {
      await User.create({
        name: adminData.name,
        email: adminData.email,
        password: adminData.password,
        role: adminData.role,
        isEmailVerified: true,
        isActive: true,
        phone: adminData.phone,
      });
    }
    console.log("👨‍💼 Admin users created\n");

    // Create comprehensive products
    const productsData = [
      // Electronics - Smartphones
      {
        name: "Apple iPhone 15 Pro Max 256GB",
        slug: "apple-iphone-15-pro-max-256gb",
        shortDescription:
          "Apple's most advanced iPhone with A17 Pro chip, titanium design, and pro camera system",
        description: `Experience the power of the iPhone 15 Pro Max. Features:

• A17 Pro chip with 6-core GPU for console-level gaming
• 6.7" Super Retina XDR display with ProMotion
• Pro camera system: 48MP Main | 12MP Ultra Wide | 12MP Telephoto (5x optical zoom)
• Titanium design - strong, light, and premium
• USB-C connector with USB 3 support
• Up to 29 hours video playback
• Emergency SOS via satellite
• Crash Detection

Includes: iPhone, USB-C Charging Cable, Documentation`,
        price: 159900,
        comparePrice: 169900,
        costPrice: 135000,
        stock: 45,
        sku: "APP-IP15PM-256-NAT",
        barcode: "8901234567890",
        category: createdCategories[0]._id,
        subcategory: "mobiles",
        store: createdStores[0]._id,
        brand: "Apple",
        images: [
          "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800&q=80",
          "https://images.unsplash.com/photo-1695048132922-1a20484d2568?w=800&q=80",
          "https://images.unsplash.com/photo-1695048132734-1a20484d2567?w=800&q=80",
        ],
        videos: ["https://www.youtube.com/watch?v=example1"],
        tags: [
          "iphone",
          "apple",
          "smartphone",
          "5g",
          "ios",
          "premium",
          "flagship",
        ],
        attributes: [
          { name: "Storage", value: "256GB" },
          { name: "RAM", value: "8GB" },
          { name: "Color", value: "Natural Titanium" },
          { name: "Display", value: '6.7" Super Retina XDR' },
          { name: "Processor", value: "A17 Pro" },
          { name: "Camera", value: "48MP + 12MP + 12MP" },
          { name: "Battery", value: "4422 mAh" },
          { name: "OS", value: "iOS 17" },
        ],
        variants: [
          {
            name: "Color",
            options: [
              "Natural Titanium",
              "Blue Titanium",
              "White Titanium",
              "Black Titanium",
            ],
          },
          { name: "Storage", options: ["256GB", "512GB", "1TB"] },
        ],
        rating: 4.9,
        totalReviews: 456,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 234,
        status: "ACTIVE",
        weight: 0.221,
        dimensions: { length: 15.99, width: 7.67, height: 0.83 },
        warranty: "1 year manufacturer warranty",
        returnPolicy: "7-day replacement policy",
        shippingClass: "express",
      },
      {
        name: "Samsung Galaxy S24 Ultra 512GB",
        slug: "samsung-galaxy-s24-ultra-512gb",
        shortDescription:
          "The ultimate Android flagship with 200MP camera and built-in S Pen",
        description: `Samsung Galaxy S24 Ultra - AI-powered innovation:

• 200MP main camera with 100x Space Zoom
• 6.8" Dynamic AMOLED 2X, 120Hz adaptive refresh rate
• Snapdragon 8 Gen 3 processor
• Built-in S Pen for precision control
• 5000mAh battery with 45W fast charging
• Titanium frame for durability
• Galaxy AI features: Live Translate, Chat Assist
• 7 years of OS updates
• Corning Gorilla Armor protection`,
        price: 134999,
        comparePrice: 149999,
        costPrice: 115000,
        stock: 35,
        sku: "SAM-S24U-512-TIT",
        barcode: "8901234567891",
        category: createdCategories[0]._id,
        subcategory: "mobiles",
        store: createdStores[0]._id,
        brand: "Samsung",
        images: [
          "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800&q=80",
          "https://images.unsplash.com/photo-1610945415480-2b4f4b3d4b4c?w=800&q=80",
        ],
        tags: ["samsung", "galaxy", "android", "5g", "s-pen", "flagship"],
        attributes: [
          { name: "Storage", value: "512GB" },
          { name: "RAM", value: "12GB" },
          { name: "Color", value: "Titanium Gray" },
          { name: "Display", value: '6.8" Dynamic AMOLED' },
          { name: "Processor", value: "Snapdragon 8 Gen 3" },
          { name: "Camera", value: "200MP + 12MP + 50MP + 10MP" },
          { name: "Battery", value: "5000 mAh" },
        ],
        rating: 4.8,
        totalReviews: 389,
        isFeatured: true,
        isBestSeller: false,
        soldCount: 167,
        status: "ACTIVE",
        weight: 0.233,
        dimensions: { length: 16.21, width: 7.89, height: 0.86 },
      },
      {
        name: "OnePlus 12 5G 256GB",
        slug: "oneplus-12-5g-256gb",
        shortDescription:
          "Flag killer with Hasselblad camera and lightning-fast charging",
        description: `OnePlus 12 - Never Settle:

• 6.82" 2K ProXDR display with 120Hz LTPO
• Snapdragon 8 Gen 3 processor
• Hasselblad-tuned triple camera: 50MP Main + 48MP Ultra + 64MP Telephoto
• 5400mAh battery with 100W SUPERVOOC charging
• 50W AIRVOOC wireless charging
• AquaTouch technology works with wet hands
• 5,400 mAh battery for all-day power
• OxygenOS 14 based on Android 14`,
        price: 64999,
        comparePrice: 69999,
        costPrice: 52000,
        stock: 75,
        sku: "ONP-12-256-FLA",
        barcode: "8901234567892",
        category: createdCategories[0]._id,
        subcategory: "mobiles",
        store: createdStores[0]._id,
        brand: "OnePlus",
        images: [
          "https://images.unsplash.com/photo-1598327105854-867198e073c8?w=800&q=80",
        ],
        tags: ["oneplus", "android", "5g", "flagship-killer"],
        attributes: [
          { name: "Storage", value: "256GB" },
          { name: "RAM", value: "12GB" },
          { name: "Color", value: "Flowy Emerald" },
          { name: "Display", value: '6.82" 2K LTPO' },
          { name: "Processor", value: "Snapdragon 8 Gen 3" },
          { name: "Camera", value: "50MP + 48MP + 64MP" },
        ],
        rating: 4.7,
        totalReviews: 234,
        isFeatured: false,
        isBestSeller: true,
        soldCount: 456,
        status: "ACTIVE",
      },

      // Electronics - Laptops
      {
        name: 'MacBook Pro 16" M3 Max 48GB/1TB',
        slug: "macbook-pro-16-m3-max-48gb-1tb",
        shortDescription:
          "The ultimate pro laptop with M3 Max chip for maximum performance",
        description: `MacBook Pro 16" with M3 Max - Boundless performance:

• Apple M3 Max chip with 16-core CPU and 40-core GPU
• 48GB unified memory for seamless multitasking
• 1TB SSD storage
• 16.2" Liquid Retina XDR display
• 22 hours battery life
• Three Thunderbolt 4 ports, HDMI, SDXC slot
• 1080p FaceTime HD camera
• Six-speaker sound system with Spatial Audio
• Studio-quality three-mic array`,
        price: 399900,
        comparePrice: 429900,
        costPrice: 340000,
        stock: 15,
        sku: "APP-MBP16-M3MAX-48-1TB",
        barcode: "8901234567893",
        category: createdCategories[0]._id,
        subcategory: "laptops",
        store: createdStores[0]._id,
        brand: "Apple",
        images: [
          "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80",
          "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800&q=80",
        ],
        tags: ["macbook", "apple", "laptop", "m3", "pro", "premium"],
        attributes: [
          { name: "Processor", value: "M3 Max (16-core CPU, 40-core GPU)" },
          { name: "RAM", value: "48GB" },
          { name: "Storage", value: "1TB SSD" },
          { name: "Display", value: '16.2" Liquid Retina XDR' },
          { name: "Battery", value: "Up to 22 hours" },
          { name: "Weight", value: "2.15 kg" },
        ],
        rating: 4.9,
        totalReviews: 89,
        isFeatured: true,
        isBestSeller: false,
        soldCount: 23,
        status: "ACTIVE",
        warranty: "1 year Apple warranty + 3 years AppleCare+ available",
      },
      {
        name: "ASUS ROG Zephyrus G16 Gaming Laptop",
        slug: "asus-rog-zephyrus-g16-gaming",
        shortDescription:
          "Ultra-slim gaming laptop with RTX 4090 and Intel Core i9",
        description: `ASUS ROG Zephyrus G16 - Game anywhere, create everything:

• 16" QHD+ 240Hz/3ms Nebula Display
• Intel Core i9-14900H (24 cores, up to 5.8GHz)
• NVIDIA GeForce RTX 4090 Laptop GPU 16GB
• 32GB DDR5 RAM, 2TB PCIe SSD
• ROG Intelligent Cooling system
• CNC-milled aluminum chassis
• Six speakers with Dolby Atmos
• 90Wh battery with 100W USB-C charging
• Windows 11 Pro`,
        price: 349999,
        comparePrice: 379999,
        costPrice: 295000,
        stock: 20,
        sku: "ASUS-ROG-G16-4090",
        barcode: "8901234567894",
        category: createdCategories[0]._id,
        subcategory: "laptops",
        store: createdStores[0]._id,
        brand: "ASUS",
        images: [
          "https://images.unsplash.com/photo-1603302576837-37561b5e8b9c?w=800&q=80",
        ],
        tags: ["gaming", "laptop", "asus", "rog", "rtx-4090"],
        attributes: [
          { name: "Processor", value: "Intel Core i9-14900H" },
          { name: "Graphics", value: "RTX 4090 16GB" },
          { name: "RAM", value: "32GB DDR5" },
          { name: "Storage", value: "2TB SSD" },
          { name: "Display", value: '16" QHD+ 240Hz' },
        ],
        rating: 4.8,
        totalReviews: 56,
        isFeatured: false,
        soldCount: 12,
        status: "ACTIVE",
      },

      // Electronics - Audio
      {
        name: "Sony WH-1000XM5 Wireless Noise Cancelling Headphones",
        slug: "sony-wh-1000xm5-wireless-headphones",
        shortDescription:
          "Industry-leading noise cancellation with exceptional sound quality",
        description: `Sony WH-1000XM5 - The best just got better:

• Industry-leading noise cancellation with Dual Noise Sensor technology
• Integrated Processor V1 for amazing sound quality
• 30-hour battery life with quick charging (3 min charge = 3 hours playback)
• Crystal clear hands-free calling with 4 beamforming mics
• Multipoint connection for seamless switching between devices
• Edge-AI powered sound upscaling
• Wearing detection for auto play/pause
• Touch sensor controls
• Foldable design for easy travel
• Includes premium carrying case and airplane adapter`,
        price: 29990,
        comparePrice: 34990,
        costPrice: 22000,
        stock: 150,
        sku: "SONY-WH1000XM5-BLK",
        barcode: "8901234567895",
        category: createdCategories[0]._id,
        subcategory: "audio",
        store: createdStores[0]._id,
        brand: "Sony",
        images: [
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80",
          "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&q=80",
        ],
        tags: [
          "headphones",
          "sony",
          "wireless",
          "noise-cancelling",
          "premium-audio",
        ],
        attributes: [
          { name: "Type", value: "Over-ear, Wireless" },
          { name: "Battery Life", value: "30 hours" },
          { name: "Noise Cancellation", value: "Yes, Industry-leading" },
          { name: "Connectivity", value: "Bluetooth 5.2, NFC" },
          { name: "Weight", value: "250g" },
          { name: "Color", value: "Black" },
        ],
        variants: [
          { name: "Color", options: ["Black", "Silver", "Midnight Blue"] },
        ],
        rating: 4.9,
        totalReviews: 1234,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 567,
        status: "ACTIVE",
        warranty: "2 years Sony India warranty",
      },
      {
        name: "Apple AirPods Pro (2nd Gen) with USB-C",
        slug: "apple-airpods-pro-2nd-gen-usb-c",
        shortDescription:
          "Adaptive Audio, up to 2x more noise cancellation, and USB-C charging",
        description: `AirPods Pro (2nd generation) - Magical experience:

• Apple H2 chip for powerful audio performance
• Up to 2x more Active Noise Cancellation
• Adaptive Audio automatically blends noise control
• Transparency mode with lower volume sounds
• Personalized Spatial Audio with dynamic head tracking
• Touch control for managing playback
• IP54 dust, sweat, and water resistant
• MagSafe Charging Case with USB-C
• Up to 6 hours of listening time
• Find My with Precision Finding for case`,
        price: 24900,
        comparePrice: 26900,
        costPrice: 19500,
        stock: 200,
        sku: "APP-AIRPODS-PRO2-USB",
        barcode: "8901234567896",
        category: createdCategories[0]._id,
        subcategory: "audio",
        store: createdStores[0]._id,
        brand: "Apple",
        images: [
          "https://images.unsplash.com/photo-1603351154351-5e2d0600bb77?w=800&q=80",
        ],
        tags: ["airpods", "apple", "earbuds", "wireless", "tws"],
        attributes: [
          { name: "Type", value: "In-ear, TWS" },
          { name: "Battery", value: "6 hours + 24 hours with case" },
          { name: "Noise Cancellation", value: "Yes, Adaptive" },
          { name: "Chip", value: "H2" },
        ],
        rating: 4.9,
        totalReviews: 3456,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 1234,
        status: "ACTIVE",
      },

      // Electronics - Wearables
      {
        name: "Apple Watch Ultra 2 GPS + Cellular",
        slug: "apple-watch-ultra-2-gps-cellular",
        shortDescription:
          "The most rugged and capable Apple Watch for extreme sports and adventures",
        description: `Apple Watch Ultra 2 - Built for extremes:

• 49mm titanium case for ultimate durability
• Always-on Retina display (3000 nits brightness)
• Dual-frequency GPS (GPS + GLONASS + Galileo + BeiDou + QZSS)
• Precision dual-frequency GPS for accuracy
• Water resistant to 100m, EN13319 certified
• S9 SiP with 64GB storage
• Up to 72 hours battery life in low-power mode
• Action button for instant controls
• Siren for emergency situations
• Depth gauge and water temperature sensor
• Dual speakers for louder calls
• Three-mic array with wind noise reduction
• Night mode with red LED for night vision
• Precision Finding for iPhone`,
        price: 89900,
        comparePrice: 94900,
        costPrice: 72000,
        stock: 40,
        sku: "APP-ULTRA2-TI",
        barcode: "8901234567897",
        category: createdCategories[0]._id,
        subcategory: "wearables",
        store: createdStores[0]._id,
        brand: "Apple",
        images: [
          "https://images.unsplash.com/photo-1695048133103-1a20484d2566?w=800&q=80",
        ],
        tags: ["apple-watch", "wearable", "fitness", "gps", "cellular"],
        attributes: [
          { name: "Case Size", value: "49mm" },
          { name: "Material", value: "Titanium" },
          { name: "Connectivity", value: "GPS + Cellular" },
          { name: "Water Resistance", value: "100m" },
          { name: "Battery", value: "Up to 36 hours" },
          { name: "Display", value: "Always-on Retina" },
        ],
        rating: 4.8,
        totalReviews: 234,
        isFeatured: true,
        soldCount: 89,
        status: "ACTIVE",
      },

      // Fashion - Men's Clothing
      {
        name: "US Polo Assn. Men's Regular Fit Polo T-Shirt",
        slug: "us-polo-assn-mens-regular-fit-polo",
        shortDescription:
          "Classic polo t-shirt for casual and semi-formal occasions",
        description: `US Polo Assn. Men's Polo T-Shirt:

• Premium cotton pique fabric for comfort
• Regular fit for easy movement
• Ribbed collar with contrast tipping
• Two-button placket
• Side slits for better fit
• Embroidered USPA logo on chest
• Machine washable
• Available in multiple colors`,
        price: 1499,
        comparePrice: 2499,
        costPrice: 900,
        stock: 500,
        sku: "USPA-M-POLO-001",
        barcode: "8901234567898",
        category: createdCategories[1]._id,
        subcategory: "mens-clothing",
        store: createdStores[1]._id,
        brand: "US Polo Assn.",
        images: [
          "https://images.unsplash.com/photo-1598032895397-b9472444bf93?w=800&q=80",
        ],
        tags: ["polo", "t-shirt", "casual", "men-fashion"],
        attributes: [
          { name: "Fit", value: "Regular" },
          { name: "Fabric", value: "Cotton Pique" },
          { name: "Sleeves", value: "Short Sleeves" },
          { name: "Pattern", value: "Solid" },
        ],
        variants: [
          {
            name: "Color",
            options: ["Navy Blue", "Maroon", "Black", "White", "Olive Green"],
          },
          { name: "Size", options: ["S", "M", "L", "XL", "XXL"] },
        ],
        rating: 4.5,
        totalReviews: 2345,
        isFeatured: false,
        isBestSeller: true,
        soldCount: 3456,
        status: "ACTIVE",
      },
      {
        name: "Levi's 512 Slim Taper Fit Jeans",
        slug: "levis-512-slim-taper-fit-jeans",
        shortDescription: "Modern slim taper fit jeans with stretch comfort",
        description: `Levi's 512 Slim Taper Fit Jeans:

• Slim through thigh with tapered leg opening
• Advanced stretch technology for all-day comfort
• Classic five-pocket styling
• Leather brand patch at back waist
• Zip fly with button closure
• Made with sustainable water<Less™ techniques
• Available in multiple washes`,
        price: 2799,
        comparePrice: 3999,
        costPrice: 1600,
        stock: 300,
        sku: "LEVI-512-JEAN-IND",
        barcode: "8901234567899",
        category: createdCategories[1]._id,
        subcategory: "mens-clothing",
        store: createdStores[1]._id,
        brand: "Levi's",
        images: [
          "https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&q=80",
        ],
        tags: ["jeans", "levis", "denim", "slim-fit"],
        attributes: [
          { name: "Fit", value: "Slim Taper" },
          { name: "Fabric", value: "98% Cotton, 2% Elastane" },
          { name: "Closure", value: "Zipper Fly" },
          { name: "Rise", value: "Mid Rise" },
        ],
        variants: [
          { name: "Color", options: ["Indigo", "Black", "Light Blue Wash"] },
          { name: "Size", options: ["28", "30", "32", "34", "36", "38"] },
        ],
        rating: 4.6,
        totalReviews: 1567,
        isFeatured: true,
        soldCount: 2345,
        status: "ACTIVE",
      },

      // Fashion - Women's Clothing
      {
        name: "Biba Women's Embroidered Cotton Kurta",
        slug: "biba-womens-embroidered-cotton-kurta",
        shortDescription: "Elegant ethnic wear with traditional embroidery",
        description: `Biba Women's Kurta:

• Pure cotton fabric for breathability
• Beautiful thread embroidery on neckline
• Three-quarter sleeves with embellished cuffs
• Straight cut design
• Round neck with button closure
• Pair with leggings or palazzos
• Perfect for festive occasions
• Machine wash gentle cycle`,
        price: 1999,
        comparePrice: 3499,
        costPrice: 1100,
        stock: 200,
        sku: "BIBA-W-KURTA-001",
        barcode: "8901234567900",
        category: createdCategories[1]._id,
        subcategory: "womens-clothing",
        store: createdStores[1]._id,
        brand: "Biba",
        images: [
          "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800&q=80",
        ],
        tags: ["kurta", "ethnic", "women-fashion", "traditional"],
        attributes: [
          { name: "Fabric", value: "Cotton" },
          { name: "Length", value: "Calf Length" },
          { name: "Sleeves", value: "Three-quarter" },
          { name: "Pattern", value: "Embroidered" },
          { name: "Color", value: "Pista Green" },
        ],
        variants: [{ name: "Size", options: ["XS", "S", "M", "L", "XL"] }],
        rating: 4.4,
        totalReviews: 890,
        isFeatured: true,
        soldCount: 1234,
        status: "ACTIVE",
      },
      {
        name: "H&M Women's Printed Maxi Dress",
        slug: "hm-womens-printed-maxi-dress",
        shortDescription: "Flowy maxi dress with vibrant floral print",
        description: `H&M Women's Maxi Dress:

• Flowy silhouette with A-line shape
• All-over floral print
• V-neck with tie detail
• Short puff sleeves with elastic
• Ankle-length design
• Soft viscose fabric
• Perfect for summer days
• Machine wash cold`,
        price: 2999,
        comparePrice: 3999,
        costPrice: 1700,
        stock: 150,
        sku: "HM-W-MAXI-001",
        barcode: "8901234567901",
        category: createdCategories[1]._id,
        subcategory: "womens-clothing",
        store: createdStores[1]._id,
        brand: "H&M",
        images: [
          "https://images.unsplash.com/photo-1572804013427-4d7ca7268217?w=800&q=80",
        ],
        tags: ["dress", "maxi", "floral", "summer"],
        attributes: [
          { name: "Fabric", value: "100% Viscose" },
          { name: "Length", value: "Ankle-length" },
          { name: "Neckline", value: "V-neck" },
          { name: "Sleeves", value: "Short Puff" },
        ],
        variants: [{ name: "Size", options: ["XS", "S", "M", "L"] }],
        rating: 4.3,
        totalReviews: 456,
        isFeatured: false,
        soldCount: 678,
        status: "ACTIVE",
      },

      // Fashion - Footwear
      {
        name: "Nike Air Max 270 Running Shoes",
        slug: "nike-air-max-270-running-shoes",
        shortDescription: "Maximum cushioning with iconic Air Max style",
        description: `Nike Air Max 270 - Inspired by two icons:

• Largest heel Air unit yet for maximum cushioning
• Mesh upper with synthetic overlays for breathability
• Foam midsole for lightweight comfort
• Rubber outsole for durability and traction
• Stretchy inner sleeve for sock-like fit
• Heel pull tab for easy on/off
• Color: Black/White/Anthracite
• Weight: 340g (approx.)`,
        price: 7995,
        comparePrice: 10995,
        costPrice: 5200,
        stock: 400,
        sku: "NIKE-270-BLK-WHT",
        barcode: "8901234567902",
        category: createdCategories[1]._id,
        subcategory: "footwear",
        store: createdStores[1]._id,
        brand: "Nike",
        images: [
          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80",
        ],
        tags: ["nike", "shoes", "running", "air-max", "sneakers"],
        attributes: [
          { name: "Type", value: "Running Shoes" },
          { name: "Upper", value: "Mesh" },
          { name: "Closure", value: "Lace-up" },
          { name: "Sole", value: "Rubber" },
        ],
        variants: [{ name: "Size", options: ["6", "7", "8", "9", "10", "11"] }],
        rating: 4.7,
        totalReviews: 3456,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 5678,
        status: "ACTIVE",
      },
      {
        name: "Woodland Men's Leather Hiking Boots",
        slug: "woodland-mens-leather-hiking-boots",
        shortDescription: "Durable waterproof boots for outdoor adventures",
        description: `Woodland Men's Hiking Boots:

• Premium genuine leather upper
• Waterproof and breathable membrane
• High-traction rubber outsole
• Cushioned insole for comfort
• Rust-resistant hardware
• Padded collar for ankle support
• Reflective details for visibility
• Ideal for trekking and outdoor activities
• 1 year manufacturer warranty`,
        price: 4499,
        comparePrice: 6999,
        costPrice: 2800,
        stock: 180,
        sku: "WDL-HIKE-001-BRN",
        barcode: "8901234567903",
        category: createdCategories[1]._id,
        subcategory: "footwear",
        store: createdStores[1]._id,
        brand: "Woodland",
        images: [
          "https://images.unsplash.com/photo-1520215081307-1976029562e9?w=800&q=80",
        ],
        tags: ["boots", "hiking", "woodland", "outdoor", "leather"],
        attributes: [
          { name: "Type", value: "Hiking Boots" },
          { name: "Material", value: "Leather" },
          { name: "Waterproof", value: "Yes" },
          { name: "Closure", value: "Lace-up" },
        ],
        variants: [
          { name: "Size", options: ["7", "8", "9", "10", "11", "12"] },
        ],
        rating: 4.6,
        totalReviews: 1234,
        isFeatured: true,
        soldCount: 890,
        status: "ACTIVE",
      },

      // Home & Living - Furniture
      {
        name: "Wakefit Orthopaedic Memory Foam Mattress",
        slug: "wakefit-orthopaedic-memory-foam-mattress",
        shortDescription:
          "Medium firm orthopaedic mattress for back pain relief",
        description: `Wakefit Orthopaedic Mattress:

• 2-layer design: Memory foam + High resilience foam
• Medium firm feel for proper spine alignment
• Zoned support for different body parts
• Air flow channels for temperature regulation
• Removable, washable cover
• Vacuum packed for easy delivery
• 100 nights trial
• 10 years warranty
• CertiPUR certified foams
• Made in India`,
        price: 12999,
        comparePrice: 24999,
        costPrice: 8000,
        stock: 50,
        sku: "WKF-MAT-ORTHO-QN",
        barcode: "8901234567904",
        category: createdCategories[2]._id,
        subcategory: "furniture",
        store: createdStores[2]._id,
        brand: "Wakefit",
        images: [
          "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
        ],
        tags: ["mattress", "sleep", "orthopaedic", "memory-foam"],
        attributes: [
          { name: "Size", value: "Queen" },
          { name: "Thickness", value: "6 inches" },
          { name: "Firmness", value: "Medium Firm" },
          { name: "Material", value: "Memory Foam + HR Foam" },
          { name: "Warranty", value: "10 Years" },
        ],
        variants: [
          {
            name: "Size",
            options: ["Single (36x75)", "Queen (60x78)", "King (72x78)"],
          },
        ],
        rating: 4.8,
        totalReviews: 2345,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 1234,
        status: "ACTIVE",
        weight: 25,
        dimensions: { length: 198, width: 152, height: 15 },
      },
      {
        name: "Durian 3-Seater Fabric Sofa",
        slug: "durian-3-seater-fabric-sofa",
        shortDescription: "Modern fabric sofa with solid wood frame",
        description: `Durian 3-Seater Sofa:

• Solid wood frame for durability
• High-density foam cushions
• Premium linen fabric upholstery
• Removable cushion covers for easy cleaning
• Pocket spring seating for comfort
• Wooden legs with floor protectors
• Contemporary design
• Assembly service included
• Color: Beige
• Weight capacity: 300kg`,
        price: 24999,
        comparePrice: 39999,
        costPrice: 16000,
        stock: 30,
        sku: "DUR-SOFA-3S-BGE",
        barcode: "8901234567905",
        category: createdCategories[2]._id,
        subcategory: "furniture",
        store: createdStores[2]._id,
        brand: "Durian",
        images: [
          "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
        ],
        tags: ["sofa", "furniture", "living-room", "fabric-sofa"],
        attributes: [
          { name: "Seater", value: "3-Seater" },
          { name: "Material", value: "Solid Wood + Fabric" },
          { name: "Filling", value: "High-density Foam" },
          { name: "Color", value: "Beige" },
          { name: "Warranty", value: "2 Years" },
        ],
        rating: 4.5,
        totalReviews: 678,
        isFeatured: true,
        soldCount: 345,
        status: "ACTIVE",
      },

      // Home & Living - Kitchen
      {
        name: "Prestige Deluxe Plus Aluminium Pressure Cooker",
        slug: "prestige-deluxe-plus-aluminium-pressure-cooker",
        shortDescription: "5-liter pressure cooker with safety features",
        description: `Prestige Deluxe Plus Pressure Cooker:

• 5-liter capacity for family cooking
• High-quality aluminium body for even heating
• Unique safety valve for extra protection
• Ergonomic bakelite handles for comfort
• Stainless steel inner lid
• Long-lasting gasket
• 5-year warranty on cooker body
• 2-year warranty on gasket and valves
• ISI marked
• Includes gasket and weight set`,
        price: 1899,
        comparePrice: 2499,
        costPrice: 1300,
        stock: 200,
        sku: "PST-DLX-5L-AL",
        barcode: "8901234567906",
        category: createdCategories[2]._id,
        subcategory: "kitchen-dining",
        store: createdStores[2]._id,
        brand: "Prestige",
        images: [
          "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=800&q=80",
        ],
        tags: ["cooker", "pressure-cooker", "kitchen", "prestige"],
        attributes: [
          { name: "Capacity", value: "5 Liters" },
          { name: "Material", value: "Aluminium" },
          { name: "Type", value: "Pressure Cooker" },
          { name: "Color", value: "Silver" },
        ],
        rating: 4.6,
        totalReviews: 3456,
        isFeatured: false,
        isBestSeller: true,
        soldCount: 4567,
        status: "ACTIVE",
      },

      // Books & Media
      {
        name: "The Alchemist - Paulo Coelho (10th Anniversary Edition)",
        slug: "the-alchemist-paulo-coelho",
        shortDescription:
          "International bestseller about following your dreams",
        description: `The Alchemist - 10th Anniversary Edition:

• Paulo Coelho's masterpiece
• Special edition with new introduction by the author
• 208 pages
• A magical fable about following your dreams
• Translated into 80 languages
• Worldwide bestseller with over 150 million copies sold
• Includes reading group guide
• Beautiful cover design
• Published by HarperOne`,
        price: 399,
        comparePrice: 599,
        costPrice: 200,
        stock: 1000,
        sku: "BK-ALCHEMIST-PC",
        barcode: "8901234567907",
        category: createdCategories[3]._id,
        subcategory: "books",
        store: createdStores[3]._id,
        brand: "HarperOne",
        images: [
          "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&q=80",
        ],
        tags: ["book", "fiction", "philosophy", "bestseller"],
        attributes: [
          { name: "Author", value: "Paulo Coelho" },
          { name: "Format", value: "Paperback" },
          { name: "Pages", value: "208" },
          { name: "Language", value: "English" },
          { name: "Publisher", value: "HarperOne" },
        ],
        rating: 4.9,
        totalReviews: 5678,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 7890,
        status: "ACTIVE",
      },
      {
        name: "Atomic Habits: An Easy & Proven Way to Build Good Habits",
        slug: "atomic-habits-james-clear",
        shortDescription: "Transform your life with tiny changes in behavior",
        description: `Atomic Habits by James Clear:

• #1 New York Times Bestseller
• Practical strategies for forming good habits
• Breakthrough methods to eliminate bad habits
• Real-life examples and actionable advice
• 320 pages of transformative content
• Includes habit tracking templates
• Ideal for personal development
• Published by Avery
• Over 5 million copies sold worldwide`,
        price: 499,
        comparePrice: 699,
        costPrice: 280,
        stock: 800,
        sku: "BK-ATOMIC-HABITS",
        barcode: "8901234567908",
        category: createdCategories[3]._id,
        subcategory: "books",
        store: createdStores[3]._id,
        brand: "Avery",
        images: [
          "https://images.unsplash.com/photo-1621351183012-e2f9972dd9bf?w=800&q=80",
        ],
        tags: ["self-help", "habits", "psychology", "personal-development"],
        attributes: [
          { name: "Author", value: "James Clear" },
          { name: "Format", value: "Hardcover" },
          { name: "Pages", value: "320" },
          { name: "Language", value: "English" },
        ],
        rating: 4.8,
        totalReviews: 4567,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 6789,
        status: "ACTIVE",
      },

      // Sports & Fitness
      {
        name: "Cockatoo CTM-05 Motorized Treadmill",
        slug: "cockatoo-ctm-05-motorized-treadmill",
        shortDescription: "Foldable treadmill with 2.5HP motor for home use",
        description: `Cockatoo CTM-05 Treadmill:

• 2.5HP peak DC motor for silent operation
• Speed range: 1-16 km/h
• 12 preset programs for varied workouts
• Manual incline adjustment (3 levels)
• Running area: 120 x 42 cm
• Foldable design with hydraulic soft drop
• LED display for time, distance, calories, pulse
• Pulse sensors on handlebars
• Transport wheels for easy mobility
• Weight capacity: 110 kg
• Includes safety key and lubricant
• 1 year warranty on motor`,
        price: 18999,
        comparePrice: 29999,
        costPrice: 13000,
        stock: 40,
        sku: "CKT-TREAD-05",
        barcode: "8901234567909",
        category: createdCategories[4]._id,
        subcategory: "gym-equipment",
        store: createdStores[4]._id,
        brand: "Cockatoo",
        images: [
          "https://images.unsplash.com/photo-1576678927484-cc907957088c?w=800&q=80",
        ],
        tags: ["treadmill", "cardio", "fitness", "home-gym"],
        attributes: [
          { name: "Motor", value: "2.5 HP DC" },
          { name: "Speed", value: "1-16 km/h" },
          { name: "Programs", value: "12 Preset" },
          { name: "Incline", value: "3 Levels Manual" },
          { name: "Foldable", value: "Yes" },
        ],
        rating: 4.4,
        totalReviews: 890,
        isFeatured: true,
        soldCount: 456,
        status: "ACTIVE",
        weight: 45,
        dimensions: { length: 160, width: 75, height: 130 },
      },
      {
        name: "Cosco 5kg PVC Vinyl Dumbbells Set (Pair)",
        slug: "cosco-5kg-pvc-vinyl-dumbbells-pair",
        shortDescription: "Durable vinyl dumbbells for home workouts",
        description: `Cosco PVC Dumbbells:

• 5kg each (pair total 10kg)
• High-quality PVC vinyl coating
• Hexagon shape prevents rolling
• Ergonomic grip for comfortable hold
• Non-slip surface
• Ideal for strength training
• Suitable for men and women
• Corrosion resistant
• Easy to clean
• Perfect for home gym`,
        price: 1199,
        comparePrice: 1799,
        costPrice: 750,
        stock: 300,
        sku: "COSCO-DB-5KG-PR",
        barcode: "8901234567910",
        category: createdCategories[4]._id,
        subcategory: "gym-equipment",
        store: createdStores[4]._id,
        brand: "Cosco",
        images: [
          "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&q=80",
        ],
        tags: ["dumbbells", "weights", "strength-training", "home-gym"],
        attributes: [
          { name: "Weight", value: "5kg Each" },
          { name: "Material", value: "PVC Vinyl" },
          { name: "Shape", value: "Hexagon" },
          { name: "Grip", value: "Ergonomic" },
        ],
        rating: 4.5,
        totalReviews: 1234,
        isFeatured: false,
        isBestSeller: true,
        soldCount: 2345,
        status: "ACTIVE",
      },

      // Beauty & Health
      {
        name: "Mamaearth Vitamin C Face Wash for Glowing Skin",
        slug: "mamaearth-vitamin-c-face-wash",
        shortDescription:
          "Face wash with Vitamin C and Turmeric for radiant skin",
        description: `Mamaearth Vitamin C Face Wash:

• Contains Vitamin C for skin radiance
• Turmeric for even skin tone
• Helps reduce dark spots
• Deep cleans without drying
• Suitable for all skin types
• 100% toxin-free formula
• No parabens, SLS, or silicones
• Dermatologically tested
• Made with natural ingredients
• Cruelty-free and vegan
• 100ml tube`,
        price: 249,
        comparePrice: 399,
        costPrice: 130,
        stock: 1000,
        sku: "MEA-VITC-FW-100",
        barcode: "8901234567911",
        category: createdCategories[5]._id,
        subcategory: "skincare",
        store: createdStores[5]._id,
        brand: "Mamaearth",
        images: [
          "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?w=800&q=80",
        ],
        tags: ["face-wash", "skincare", "vitamin-c", "glowing-skin"],
        attributes: [
          { name: "Size", value: "100ml" },
          { name: "Skin Type", value: "All Skin Types" },
          { name: "Key Ingredients", value: "Vitamin C, Turmeric" },
          { name: "Benefits", value: "Brightening, Even Tone" },
        ],
        rating: 4.6,
        totalReviews: 8901,
        isFeatured: true,
        isBestSeller: true,
        soldCount: 12345,
        status: "ACTIVE",
      },
      {
        name: "Lakmé 9to5 Weightless Matte Mousse Foundation",
        slug: "lakme-9to5-matte-foundation",
        shortDescription: "Weightless matte foundation for all-day perfection",
        description: `Lakmé 9to5 Foundation:

• Weightless mousse texture
• Matte finish for oil-free look
• Long-lasting up to 8 hours
• Provides medium to full coverage
• Enriched with Vitamin E
• Non-comedogenic (won't clog pores)
• Available in 8 shades
• Comes with applicator sponge
• Perfect for Indian skin tones
• 18g jar`,
        price: 475,
        comparePrice: 650,
        costPrice: 280,
        stock: 400,
        sku: "LAK-9TO5-FND-SAND",
        barcode: "8901234567912",
        category: createdCategories[5]._id,
        subcategory: "makeup",
        store: createdStores[5]._id,
        brand: "Lakmé",
        images: [
          "https://images.unsplash.com/photo-1631730359585-38a4935cbec4?w=800&q=80",
        ],
        tags: ["foundation", "makeup", "matte", "lakme"],
        attributes: [
          { name: "Type", value: "Mousse Foundation" },
          { name: "Finish", value: "Matte" },
          { name: "Coverage", value: "Medium to Full" },
          { name: "Shade", value: "Sand" },
        ],
        variants: [
          {
            name: "Shade",
            options: [
              "Ivory",
              "Sand",
              "Honey",
              "Warm Beige",
              "Caramel",
              "Mocha",
            ],
          },
        ],
        rating: 4.4,
        totalReviews: 2345,
        isFeatured: false,
        soldCount: 3456,
        status: "ACTIVE",
      },

      // Automotive
      {
        name: "Michelin Primacy 4ST 195/60 R15 88H Car Tyre",
        slug: "michelin-primacy-4st-tyre",
        shortDescription:
          "Premium touring tyre for superior comfort and safety",
        description: `Michelin Primacy 4ST Tyre:

• Size: 195/60 R15 88H
• Enhanced wet braking for safety
• EverGrip technology for lasting performance
• Low rolling resistance for fuel economy
• Quiet comfort for peaceful drives
• Long tread life (up to 60,000 km)
• Premium touring tyre for sedans
• Made in India
• 5 years warranty
• Ideal for: Honda City, Toyota Corolla, Hyundai Verna`,
        price: 7890,
        comparePrice: 8990,
        costPrice: 6200,
        stock: 100,
        sku: "MIC-PRI-4ST-19560R15",
        barcode: "8901234567913",
        category: createdCategories[7]._id,
        subcategory: "spare-parts",
        store: createdStores[2]._id,
        brand: "Michelin",
        images: [
          "https://images.unsplash.com/photo-1580273835196-6f6f9b3b2b2b?w=800&q=80",
        ],
        tags: ["tyre", "car-accessories", "michelin", "safety"],
        attributes: [
          { name: "Size", value: "195/60 R15" },
          { name: "Type", value: "Tubeless" },
          { name: "Season", value: "All Season" },
          { name: "Speed Rating", value: "H (210 km/h)" },
          { name: "Load Index", value: "88 (560 kg)" },
        ],
        rating: 4.7,
        totalReviews: 456,
        isFeatured: true,
        soldCount: 234,
        status: "ACTIVE",
      },
      {
        name: "Bosch S4 005 12V 35Ah Car Battery",
        slug: "bosch-s4-005-car-battery",
        shortDescription: "Maintenance-free battery with high starting power",
        description: `Bosch S4 005 Car Battery:

• Voltage: 12V
• Capacity: 35Ah
• Cold Cranking Amps (CCA): 270A
• Maintenance-free technology
• Silver technology for longer life
• Vibration-resistant design
• Spill-proof construction
• Suitable for small cars
• 24 months warranty
• Compatible with: Maruti Alto, Hyundai i10, Tata Nano`,
        price: 3890,
        comparePrice: 4590,
        costPrice: 2800,
        stock: 80,
        sku: "BOS-S4-005-35AH",
        barcode: "8901234567914",
        category: createdCategories[7]._id,
        subcategory: "spare-parts",
        store: createdStores[2]._id,
        brand: "Bosch",
        images: [
          "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=800&q=80",
        ],
        tags: ["battery", "car-battery", "bosch", "maintenance-free"],
        attributes: [
          { name: "Voltage", value: "12V" },
          { name: "Capacity", value: "35Ah" },
          { name: "CCA", value: "270A" },
          { name: "Type", value: "Maintenance-free" },
        ],
        rating: 4.6,
        totalReviews: 789,
        isFeatured: false,
        soldCount: 456,
        status: "ACTIVE",
      },
    ];

    const createdProducts = await Product.insertMany(productsData);
    console.log(`📦 ${createdProducts.length} premium products created`);

    // ============ FIXED REVIEWS SECTION ============
    console.log("\n⭐ Creating product reviews...");

    const reviewComments = [
      "Excellent product! Exceeded my expectations.",
      "Good quality, worth the price.",
      "Great value for money. Highly recommended!",
      "Product works as advertised. Happy with purchase.",
      "Average quality. Could be better.",
      "Perfect! Exactly what I was looking for.",
      "Fast delivery and genuine product. Will buy again.",
      "Good product but packaging could be improved.",
      "Outstanding quality! Very satisfied.",
      "Decent product for the price point.",
    ];

    const reviewData = [];
    const usedCombinations = new Set(); // Track used product-user combinations

    for (const product of createdProducts) {
      // Generate 3-7 random reviews for each product
      const numReviews = Math.floor(Math.random() * 5) + 3;

      // Shuffle customers array to get random unique customers
      const shuffledCustomers = [...createdCustomers].sort(
        () => 0.5 - Math.random(),
      );

      let reviewsAdded = 0;

      for (
        let i = 0;
        i < shuffledCustomers.length && reviewsAdded < numReviews;
        i++
      ) {
        const customer = shuffledCustomers[i];
        const combinationKey = `${product._id.toString()}-${customer._id.toString()}`;

        // Skip if this user has already reviewed this product
        if (usedCombinations.has(combinationKey)) {
          continue;
        }

        const rating = Math.floor(Math.random() * 3) + 3; // Rating 3-5
        const comment =
          reviewComments[Math.floor(Math.random() * reviewComments.length)];
        const date = randomDate(new Date(2024, 0, 1), new Date());

        // Determine if verified purchase (70% chance)
        const isVerifiedPurchase = Math.random() > 0.3;

        // Add to review data
        reviewData.push({
          product: product._id,
          user: customer._id,
          store: product.store,
          rating,
          title:
            rating >= 4
              ? "Highly recommended!"
              : rating === 3
                ? "Good product"
                : "Average experience",
          content: comment,
          images:
            Math.random() > 0.7
              ? [
                  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&q=80",
                ]
              : [],
          videos: [],
          isVerifiedPurchase,
          helpfulCount: Math.floor(Math.random() * 50),
          notHelpfulCount: Math.floor(Math.random() * 10),
          reported: false,
          status: "APPROVED",
          createdAt: date,
          updatedAt: date,
        });

        usedCombinations.add(combinationKey);
        reviewsAdded++;
      }
    }

    // Insert reviews in batches to avoid potential timeouts
    let createdReviews = [];
    if (reviewData.length > 0) {
      // Insert in batches of 100
      for (let i = 0; i < reviewData.length; i += 100) {
        const batch = reviewData.slice(i, i + 100);
        const inserted = await Review.insertMany(batch, { ordered: false });
        createdReviews = [...createdReviews, ...inserted];
      }
    }
    console.log(
      `⭐ ${createdReviews.length} product reviews created (unique user-product combinations)`,
    );

    // Update product ratings based on reviews
    console.log("\n📊 Updating product ratings...");
    for (const product of createdProducts) {
      const productReviews = reviewData.filter(
        (r) => r.product.toString() === product._id.toString(),
      );

      if (productReviews.length > 0) {
        const avgRating =
          productReviews.reduce((acc, r) => acc + r.rating, 0) /
          productReviews.length;

        await Product.findByIdAndUpdate(product._id, {
          rating: parseFloat(avgRating.toFixed(1)),
          totalReviews: productReviews.length,
        });
      }
    }
    console.log("✅ Product ratings updated");
    // ============ END OF FIXED REVIEWS SECTION ============

    // Create orders
    const orderStatuses = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];
    const paymentMethods = [
      "UPI",
      "Credit Card",
      "Debit Card",
      "Net Banking",
      "COD",
      "EMI",
    ];
    const paymentStatuses = ["PAID", "PENDING", "REFUNDED"];

    const orderData = [];

    for (let i = 0; i < 100; i++) {
      const customer = randomElement(createdCustomers);
      const numItems = Math.floor(Math.random() * 4) + 1;
      const status = randomElement(orderStatuses);
      const paymentMethod = randomElement(paymentMethods);
      const paymentStatus =
        status === "CANCELLED" ? "REFUNDED" : randomElement(paymentStatuses);
      const orderDate = randomDate(new Date(2024, 0, 1), new Date());

      const items = [];
      let subtotal = 0;

      for (let j = 0; j < numItems; j++) {
        const product = randomElement(createdProducts);
        const quantity = Math.floor(Math.random() * 3) + 1;
        const price = product.price;
        const total = price * quantity;
        subtotal += total;

        items.push({
          product: product._id,
          name: product.name,
          sku: product.sku,
          quantity,
          price,
          total,
          store: product.store,
          status:
            status === "DELIVERED"
              ? "DELIVERED"
              : status === "CANCELLED"
                ? "CANCELLED"
                : "CONFIRMED",
        });
      }

      const shippingCharge = subtotal > 499 ? 0 : 49;
      const tax = subtotal * 0.18;
      const total = subtotal + shippingCharge + tax;

      const customerAddress =
        customer.addresses && customer.addresses.length > 0
          ? customer.addresses[0]
          : {
              street: "Default Street",
              city: "City",
              state: "State",
              pincode: "000000",
              country: "India",
            };

      orderData.push({
        orderNumber: `ORD-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
        user: customer._id,
        items,
        subtotal,
        shippingCharge,
        tax,
        total,
        status,
        paymentMethod,
        paymentStatus,
        shippingAddress: {
          street: customerAddress.street,
          city: customerAddress.city,
          state: customerAddress.state,
          pincode: customerAddress.pincode,
          country: customerAddress.country,
          phone: customer.phone || "9876543210",
        },
        billingAddress: {
          street: customerAddress.street,
          city: customerAddress.city,
          state: customerAddress.state,
          pincode: customerAddress.pincode,
          country: customerAddress.country,
        },
        deliveryDate:
          status === "DELIVERED"
            ? new Date(orderDate.getTime() + 5 * 24 * 60 * 60 * 1000)
            : null,
        estimatedDelivery: new Date(
          orderDate.getTime() + 7 * 24 * 60 * 60 * 1000,
        ),
        createdAt: orderDate,
        updatedAt: orderDate,
      });
    }

    const createdOrders = await Order.insertMany(orderData);
    console.log(`📦 ${createdOrders.length} sample orders created`);

    // Create coupons
    const couponsData = [
      {
        code: "WELCOME10",
        description: "10% off on your first order",
        discountType: "PERCENTAGE",
        discountValue: 10,
        minOrderValue: 299,
        maxDiscount: 500,
        startDate: new Date(),
        endDate: new Date(2025, 11, 31),
        isActive: true,
        usageLimit: 10000,
        usedCount: 3456,
        perUserLimit: 1,
        firstTimeOnly: true,
      },
      {
        code: "SAVE500",
        description: "Flat ₹500 off on orders above ₹2999",
        discountType: "FIXED",
        discountValue: 500,
        minOrderValue: 2999,
        maxDiscount: 500,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        isActive: true,
        usageLimit: 5000,
        usedCount: 1234,
        perUserLimit: 1,
      },
      {
        code: "FREESHIP",
        description: "Free shipping on all orders",
        discountType: "FREE_SHIPPING",
        discountValue: 0,
        minOrderValue: 0,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        isActive: true,
        usageLimit: 5000,
        usedCount: 2345,
      },
      {
        code: "FESTIVE25",
        description: "25% off on festive collection",
        discountType: "PERCENTAGE",
        discountValue: 25,
        minOrderValue: 999,
        maxDiscount: 2000,
        startDate: new Date(),
        endDate: new Date(2024, 10, 15),
        isActive: true,
        usageLimit: 2000,
        usedCount: 567,
      },
      {
        code: "ELECTRO15",
        description: "15% off on electronics",
        discountType: "PERCENTAGE",
        discountValue: 15,
        minOrderValue: 1999,
        maxDiscount: 3000,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        isActive: true,
        usageLimit: 3000,
        usedCount: 890,
        applicableCategories: [createdCategories[0]._id],
      },
      {
        code: "FASHION20",
        description: "20% off on fashion",
        discountType: "PERCENTAGE",
        discountValue: 20,
        minOrderValue: 1499,
        maxDiscount: 1500,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        isActive: true,
        usageLimit: 3000,
        usedCount: 678,
        applicableCategories: [createdCategories[1]._id],
      },
    ];

    const createdCoupons = await Coupon.insertMany(couponsData);
    console.log(`🎟️ ${createdCoupons.length} coupons created`);

    // Create banners
    const bannersData = [
      {
        title: "Big Billion Days Sale",
        subtitle: "Up to 80% off on Electronics, Fashion & More",
        image:
          "https://images.unsplash.com/photo-1607083206968-13611e3d76db?w=1200&q=80",
        link: "/sale/big-billion-days",
        position: "HOME_TOP",
        isActive: true,
        startDate: new Date(),
        endDate: new Date(2024, 10, 15),
        sortOrder: 1,
        clicks: 0,
        views: 0,
      },
      {
        title: "iPhone 15 Pro Max",
        subtitle: "Starting at ₹1,59,900 with no cost EMI",
        image:
          "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=1200&q=80",
        link: "/product/apple-iphone-15-pro-max-256gb",
        position: "HOME_MIDDLE",
        isActive: true,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        sortOrder: 2,
        clicks: 0,
        views: 0,
      },
      {
        title: "Fashion Fest",
        subtitle: "Min 50% off on top brands",
        image:
          "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=80",
        link: "/category/fashion",
        position: "HOME_MIDDLE",
        isActive: true,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        sortOrder: 3,
        clicks: 0,
        views: 0,
      },
      {
        title: "Home Makeover Sale",
        subtitle: "Up to 40% off on furniture & decor",
        image:
          "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=80",
        link: "/category/home-living",
        position: "HOME_BOTTOM",
        isActive: true,
        startDate: new Date(),
        endDate: new Date(2024, 11, 31),
        sortOrder: 4,
        clicks: 0,
        views: 0,
      },
    ];

    const createdBanners = await Banner.insertMany(bannersData);
    console.log(`🖼️ ${createdBanners.length} banners created\n`);

    // Update store statistics
    for (const store of createdStores) {
      const storeProducts = createdProducts.filter(
        (p) => p.store.toString() === store._id.toString(),
      );
      const storeOrders = orderData.filter((o) =>
        o.items.some(
          (item: any) => item.store.toString() === store._id.toString(),
        ),
      );

      store.totalSales = storeOrders.length;
      if (storeProducts.length > 0) {
        store.rating = parseFloat(
          (
            storeProducts.reduce((acc, p) => acc + (p.rating || 4.5), 0) /
            storeProducts.length
          ).toFixed(1),
        );
        store.totalReviews = storeProducts.reduce(
          (acc, p) => acc + (p.totalReviews || 0),
          0,
        );
      }
      await store.save();
    }

    // Generate sales report data
    console.log("📊 Sales Summary:");
    console.log("─────────────────────────────────────────");
    console.log(`Total Orders: ${createdOrders.length}`);
    console.log(
      `Total Revenue: ₹${orderData.reduce((acc, o) => acc + o.total, 0).toLocaleString()}`,
    );
    console.log(
      `Total Products Sold: ${orderData.reduce((acc, o) => acc + o.items.reduce((sum: number, item: any) => sum + item.quantity, 0), 0)}`,
    );
    console.log(
      `Average Order Value: ₹${Math.round(orderData.reduce((acc, o) => acc + o.total, 0) / orderData.length).toLocaleString()}`,
    );

    // Group orders by status
    const statusCounts = orderData.reduce((acc: any, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});

    console.log("\n📈 Order Status Breakdown:");
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status.padEnd(12)}: ${count}`);
    });

    console.log("\n✅ ─────────────────────────────────────");
    console.log("   Database seeded successfully with professional data!");
    console.log("─────────────────────────────────────────");
    console.log("\n🔑 Admin Login Credentials:");
    console.log("─────────────────────────────────────────");
    console.log(`  SUPER_ADMIN    superadmin@bazaar.in    Super@123`);
    console.log(`  ADMIN          admin@bazaar.in         Admin@123`);
    console.log("\n👤 Seller Credentials:");
    sellersData.slice(0, 3).forEach((u) => {
      console.log(`  SELLER         ${u.email.padEnd(25)} ${u.password}`);
    });
    console.log("\n👥 Customer Credentials:");
    customersData.slice(0, 3).forEach((u) => {
      console.log(`  CUSTOMER       ${u.email.padEnd(25)} Customer@123`);
    });
    console.log("─────────────────────────────────────────");
    console.log("\n🚀 Quick Start Commands:");
    console.log("  npm run dev        - Start development server");
    console.log("  npm run seed       - Re-run this seeder");
    console.log("  npm test           - Run tests\n");
    console.log("🌐 API Endpoints:");
    console.log("  http://localhost:5000/api");
    console.log("  http://localhost:5000/health");
    console.log("  http://localhost:5000/api-docs (if Swagger configured)\n");
    console.log("📊 Sample Queries:");
    console.log("  GET /api/products?limit=10&sort=-rating");
    console.log("  GET /api/categories/electronics/products");
    console.log("  GET /api/orders/my-orders");
    console.log("  POST /api/auth/login\n");

    process.exit(0);
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  }
}

seed();
