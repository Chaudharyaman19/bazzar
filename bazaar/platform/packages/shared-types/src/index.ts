// ============================================================
// BAZAAR PLATFORM - SHARED TYPES
// ============================================================

export type UserRole = "SUPER_ADMIN" | "ADMIN" | "SELLER" | "CUSTOMER";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type ProductStatus = "DRAFT" | "ACTIVE" | "INACTIVE" | "OUT_OF_STOCK";
export type StoreStatus = "PENDING" | "APPROVED" | "SUSPENDED" | "REJECTED";

// ─── User ──────────────────────────────────────────────────
export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isTwoFactorEnabled: boolean;
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  _id?: string;
  label: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

// ─── Store ─────────────────────────────────────────────────
export interface Store {
  _id: string;
  name: string;
  slug: string;
  description: string;
  logo?: string;
  banner?: string;
  owner: string | User;
  status: StoreStatus;
  rating: number;
  totalReviews: number;
  totalSales: number;
  commissionRate: number;
  bankDetails?: BankDetails;
  createdAt: string;
  updatedAt: string;
}

export interface BankDetails {
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
}

// ─── Category ──────────────────────────────────────────────
export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  parent?: string | Category;
  children?: Category[];
  isActive: boolean;
  sortOrder: number;
}

// ─── Product ───────────────────────────────────────────────
export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  images: string[];
  price: number;
  comparePrice?: number;
  costPrice?: number;
  sku: string;
  stock: number;
  category: string | Category;
  subcategory?: string | Category;
  store: string | Store;
  tags: string[];
  attributes: ProductAttribute[];
  variants: ProductVariant[];
  rating: number;
  totalReviews: number;
  status: ProductStatus;
  isFeatured: boolean;
  weight?: number;
  dimensions?: Dimensions;
  createdAt: string;
  updatedAt: string;
}

export interface ProductAttribute {
  name: string;
  value: string;
}

export interface ProductVariant {
  _id?: string;
  name: string;
  options: VariantOption[];
}

export interface VariantOption {
  value: string;
  price?: number;
  stock?: number;
  sku?: string;
}

export interface Dimensions {
  length: number;
  width: number;
  height: number;
  unit: "cm" | "inch";
}

// ─── Cart ──────────────────────────────────────────────────
export interface Cart {
  _id: string;
  user: string | User;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon?: string;
  updatedAt: string;
}

export interface CartItem {
  _id?: string;
  product: string | Product;
  quantity: number;
  price: number;
  selectedVariant?: string;
  store: string | Store;
}

// ─── Order ─────────────────────────────────────────────────
export interface Order {
  _id: string;
  orderNumber: string;
  user: string | User;
  items: OrderItem[];
  shippingAddress: Address;
  billing: OrderBilling;
  payment: PaymentInfo;
  status: OrderStatus;
  statusHistory: StatusHistory[];
  notes?: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  product: string | Product;
  store: string | Store;
  quantity: number;
  price: number;
  selectedVariant?: string;
  status: OrderStatus;
  commission: number;
}

export interface OrderBilling {
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  coupon?: string;
}

export interface PaymentInfo {
  method: string;
  status: PaymentStatus;
  transactionId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
}

export interface StatusHistory {
  status: OrderStatus;
  timestamp: string;
  message?: string;
}

// ─── Review ────────────────────────────────────────────────
export interface Review {
  _id: string;
  product: string | Product;
  user: string | User;
  store: string | Store;
  rating: number;
  title: string;
  content: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  isApproved: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Conversation / Chat ───────────────────────────────────
export interface Conversation {
  _id: string;
  participants: (string | User)[];
  product?: string | Product;
  lastMessage?: Message;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  _id: string;
  conversation: string;
  sender: string | User;
  content: string;
  type: "text" | "image" | "file";
  fileUrl?: string;
  readBy: (string | User)[];
  createdAt: string;
}

// ─── Notification ──────────────────────────────────────────
export interface Notification {
  _id: string;
  user: string | User;
  title: string;
  body: string;
  type: "order" | "payment" | "message" | "promotion" | "system";
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
}

// ─── Analytics ─────────────────────────────────────────────
export interface Analytics {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  revenueChange: number;
  ordersChange: number;
  customersChange: number;
  topProducts: TopProduct[];
  revenueByDay: ChartData[];
  ordersByStatus: StatusCount[];
  categoryBreakdown: CategoryData[];
}

export interface TopProduct {
  product: Product;
  sales: number;
  revenue: number;
}

export interface ChartData {
  date: string;
  value: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface CategoryData {
  category: string;
  count: number;
  revenue: number;
}

// ─── API Response ──────────────────────────────────────────
export interface APIResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  error?: any;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// ─── Auth ──────────────────────────────────────────────────
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// ─── Wishlist ──────────────────────────────────────────────
export interface Wishlist {
  _id: string;
  user: string | User;
  products: (string | Product)[];
  createdAt: string;
}

// ─── Wallet ────────────────────────────────────────────────
export type WalletTransactionType = "CREDIT" | "DEBIT";
export type WalletTransactionStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface WalletTransaction {
  _id?: string;
  type: WalletTransactionType;
  amount: number;
  description: string;
  reference?: string;
  status: WalletTransactionStatus;
  createdAt?: string;
}

export interface Wallet {
  _id: string;
  user: string | User;
  balance: number;
  totalEarned: number;
  totalWithdrawn: number;
  transactions: WalletTransaction[];
  bankDetails?: BankDetails;
  createdAt: string;
  updatedAt: string;
}

// ─── Booking ───────────────────────────────────────────────
export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export interface Booking {
  _id: string;
  bookingNumber: string;
  user: string | User;
  store: string | Store;
  product?: string | Product;
  serviceType: string;
  scheduledDate: string;
  scheduledTime: string;
  duration: number;
  status: BookingStatus;
  notes?: string;
  customerNotes?: string;
  amount: number;
  isPaid: boolean;
  statusHistory: { status: string; timestamp: string; message?: string }[];
  createdAt: string;
  updatedAt: string;
}

// ─── Activity Log ──────────────────────────────────────────
export type ActivityLevel = "info" | "warning" | "error" | "success";

export interface ActivityLog {
  _id: string;
  user?: string | User;
  action: string;
  entity?: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  level: ActivityLevel;
  createdAt: string;
}

// ─── Coupon ────────────────────────────────────────────────
export interface Coupon {
  _id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

// ─── Platform Config ───────────────────────────────────────
export interface PlatformConfig {
  platformName: string;
  platformFee: number;
  defaultCommission: number;
  razorpayKeyId: string;
  supportEmail: string;
  maintenanceMode: boolean;
}
