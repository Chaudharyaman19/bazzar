import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = sessionStorage.getItem("bazaar_access_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 - auto logout
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      sessionStorage.removeItem("bazaar_access_token");
      sessionStorage.removeItem("bazaar_user");
      window.location.href = "/auth/login";
    }
    return Promise.reject(err);
  },
);

// ─── Auth ────────────────────────────────────────────────────
export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  register: (data: any) => api.post("/auth/register", data),
  logout: () => api.post("/auth/logout"),
  me: () => api.get("/auth/me"),
  updateProfile: (data: any) => api.put("/auth/profile", data),
  changePassword: (data: any) => api.put("/auth/change-password", data),
};

// ─── Products ────────────────────────────────────────────────
export const productApi = {
  getAll: (params?: any) => api.get("/products", { params }),
  getFeatured: () => api.get("/products/featured"),
  getBestSellers: () => api.get("/products/best-sellers"),
  getBySlug: (slug: string) => api.get(`/products/${slug}`),
  getSellerProducts: (params?: any) =>
    api.get("/products/seller/my", { params }),
  create: (data: any) => api.post("/products", data),
  update: (id: string, data: any) => api.put(`/products/${id}`, data),
  delete: (id: string) => api.delete(`/products/${id}`),
  search: (q: string, params?: any) =>
    api.get("/products", { params: { search: q, ...params } }),
};

// ─── Categories ──────────────────────────────────────────────
export const categoryApi = {
  getAll: () => api.get("/categories"),
  getBySlug: (slug: string) => api.get(`/categories/${slug}`),
  getProducts: (slug: string, params?: any) =>
    api.get(`/categories/${slug}/products`, { params }),
};

// ─── Cart ────────────────────────────────────────────────────
export const cartApi = {
  get: () => api.get("/cart"),
  addItem: (data: {
    product: string;
    quantity: number;
    selectedVariant?: string;
  }) => api.post("/cart/items", data),
  updateItem: (itemId: string, quantity: number) =>
    api.put(`/cart/items/${itemId}`, { quantity }),
  removeItem: (itemId: string) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete("/cart"),
};

// ─── Orders ──────────────────────────────────────────────────
export const orderApi = {
  create: (data: any) => api.post("/orders", data),
  getMyOrders: (params?: any) => api.get("/orders/my", { params }),
  getById: (id: string) => api.get(`/orders/${id}`),
  cancel: (id: string, reason?: string) =>
    api.post(`/orders/${id}/cancel`, { reason }),
  getSellerOrders: (params?: any) => api.get("/orders/seller", { params }),
  updateStatus: (id: string, status: string) =>
    api.put(`/orders/${id}/status`, { status }),
  getAll: (params?: any) => api.get("/orders/admin/all", { params }),
};

// ─── Wallet ──────────────────────────────────────────────────
export const walletApi = {
  get: () => api.get("/wallet"),
  getTransactions: () => api.get("/wallet/transactions"),
  addMoney: (amount: number, method: string) =>
    api.post("/wallet/add", { amount, method }),
  withdraw: (amount: number) => api.post("/wallet/withdraw", { amount }),
};

// ─── Reviews ─────────────────────────────────────────────────
export const reviewApi = {
  getProductReviews: (productId: string, params?: any) =>
    api.get(`/reviews/product/${productId}`, { params }),
  create: (data: any) => api.post("/reviews", data),
  update: (id: string, data: any) => api.put(`/reviews/${id}`, data),
  delete: (id: string) => api.delete(`/reviews/${id}`),
  markHelpful: (id: string) => api.post(`/reviews/${id}/helpful`),
};

// ─── Wishlist ─────────────────────────────────────────────────
export const wishlistApi = {
  get: () => api.get("/wishlist"),
  add: (productId: string) => api.post("/wishlist", { product: productId }),
  remove: (productId: string) => api.delete(`/wishlist/${productId}`),
};

// ─── Stores ──────────────────────────────────────────────────
export const storeApi = {
  getAll: (params?: any) => api.get("/stores", { params }),
  getBySlug: (slug: string) => api.get(`/stores/${slug}`),
  getMyStore: () => api.get("/stores/my"),
  updateMyStore: (data: any) => api.put("/stores/my", data),
};

// ─── Notifications ────────────────────────────────────────────
export const notificationApi = {
  getAll: (params?: any) => api.get("/notifications", { params }),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put("/notifications/mark-all-read"),
  getUnreadCount: () => api.get("/notifications/unread-count"),
};

// ─── Addresses ───────────────────────────────────────────────
export const addressApi = {
  getAll: () => api.get("/addresses"),
  add: (data: any) => api.post("/addresses", data),
  update: (id: string, data: any) => api.put(`/addresses/${id}`, data),
  delete: (id: string) => api.delete(`/addresses/${id}`),
  setDefault: (id: string) => api.put(`/addresses/${id}/default`),
};

// ─── Bookings ────────────────────────────────────────────────
export const bookingApi = {
  getMyBookings: (params?: any) => api.get("/bookings/my", { params }),
  create: (data: any) => api.post("/bookings", data),
  getById: (id: string) => api.get(`/bookings/${id}`),
  cancel: (id: string) => api.post(`/bookings/${id}/cancel`),
  getStoreBookings: (params?: any) => api.get("/bookings/store", { params }),
};

// ─── Analytics ────────────────────────────────────────────────
export const analyticsApi = {
  getDashboard: () => api.get("/analytics/dashboard"),
  getSellerAnalytics: () => api.get("/analytics/seller"),
  getSalesChart: (period?: string) =>
    api.get("/analytics/sales", { params: { period } }),
};

// ─── Admin ────────────────────────────────────────────────────
export const adminApi = {
  getDashboard: () => api.get("/admin/dashboard"),
  getUsers: (params?: any) => api.get("/admin/users", { params }),
  updateUser: (id: string, data: any) => api.put(`/admin/users/${id}`, data),
  getStores: (params?: any) => api.get("/stores", { params }),
  approveStore: (id: string) =>
    api.put(`/stores/${id}/status`, { status: "APPROVED" }),
  suspendStore: (id: string, reason?: string) =>
    api.put(`/stores/${id}/status`, { status: "SUSPENDED" }),
  getOrders: (params?: any) => api.get("/orders/admin/all", { params }),
  getCoupons: (params?: any) => api.get("/admin/coupons", { params }),
  createCoupon: (data: any) => api.post("/admin/coupons", data),
  updateCoupon: (id: string, data: any) =>
    api.put(`/admin/coupons/${id}`, data),
  deleteCoupon: (id: string) => api.delete(`/admin/coupons/${id}`),
  getActivityLogs: (params?: any) =>
    api.get("/admin/activity-logs", { params }),
};
