"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  CreditCard,
  Truck,
  MapPin,
  Loader2,
  Wallet,
  Zap,
  Shield,
  Lock,
  Plus,
  ChevronDown,
} from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { orderApi, addressApi, walletApi, api } from "@/lib/api";
import toast from "react-hot-toast";

// Declare Razorpay on window
declare global {
  interface Window {
    Razorpay: any;
  }
}

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

// Load Razorpay SDK script once
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector('script[src*="razorpay"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.error("Failed to load Razorpay SDK");
      resolve(false);
    };
    document.head.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, shipping, tax, discount, total, fetchCart } =
    useCartStore();
  const { user } = useAuthStore();

  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<
    "razorpay" | "Wallet" | "COD"
  >("razorpay");
  const [walletBalance, setWalletBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [rzpKeyId, setRzpKeyId] = useState("");
  const [newAddr, setNewAddr] = useState({
    label: "HOME",
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    phone: "",
  });

  const rzpRef = useRef<any>(null); // holds Razorpay instance

  useEffect(() => {
    setMounted(true);
    if (!user) {
      router.push("/auth/login?redirect=/checkout");
      return;
    }

    // Parallel load
    Promise.all([
      addressApi.getAll(),
      walletApi.get(),
      api.get("/payment/key"),
      fetchCart(),
    ])
      .then(([addrRes, walletRes, keyRes]) => {
        const addrs = addrRes.data.data || [];
        setAddresses(addrs);
        const def = addrs.find((a: any) => a.isDefault) || addrs[0];
        if (def) setSelectedAddressId(def._id);
        if (addrs.length === 0) setUseNewAddress(true);

        setWalletBalance(walletRes.data.data?.balance || 0);
        setRzpKeyId(
          keyRes.data.data?.keyId ||
            process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
            "",
        );
      })
      .catch((err) => {
        console.error("Checkout init error:", err);
        // Pre-fill phone from user profile
        setNewAddr((a) => ({ ...a, phone: user?.phone || "" }));
      });

    // Pre-load Razorpay script in background
    loadRazorpayScript();
  }, [user]);

  if (!mounted || !user) return null;

  // If cart is empty and no successful order, go back to cart
  if (items.length === 0 && !orderSuccess) {
    if (typeof window !== "undefined") router.replace("/cart");
    return null;
  }

  const grandTotal =
    typeof total === "function"
      ? subtotal + (shipping ?? 49) + (tax || 0) - (discount || 0)
      : total || subtotal + (shipping ?? 49) + (tax || 0) - (discount || 0);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const getShippingAddress = (): any | null => {
    if (useNewAddress) {
      if (!newAddr.street.trim()) {
        toast.error("Street address is required");
        return null;
      }
      if (!newAddr.city.trim()) {
        toast.error("City is required");
        return null;
      }
      if (!newAddr.state.trim()) {
        toast.error("State is required");
        return null;
      }
      if (!newAddr.pincode.trim()) {
        toast.error("Pincode is required");
        return null;
      }
      const phone = newAddr.phone.trim() || user.phone || "";
      if (!phone) {
        toast.error("Phone number is required for delivery");
        return null;
      }
      return { ...newAddr, phone };
    }

    const addr = addresses.find((a) => a._id === selectedAddressId);
    if (!addr) {
      toast.error("Please select a delivery address");
      return null;
    }
    return {
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      country: addr.country || "India",
      phone: user.phone || "",
    };
  };

  const buildOrderItems = () =>
    items.map((item: any) => ({
      product:
        typeof item.product === "object" ? item.product._id : item.product,
      quantity: item.quantity,
      price: item.price || item.product?.price || 0,
      store:
        typeof item.product === "object"
          ? item.product?.store || item.store
          : item.store,
      selectedVariant: item.selectedVariant || undefined,
    }));

  // ─── Create order in our DB ──────────────────────────────────────────────────
  const createInternalOrder = async (): Promise<any | null> => {
    const shippingAddress = getShippingAddress();
    if (!shippingAddress) return null;

    try {
      const res = await orderApi.create({
        items: buildOrderItems(),
        shippingAddress,
        billingAddress: shippingAddress,
        paymentMethod:
          paymentMethod === "razorpay" ? "Credit Card" : paymentMethod,
        subtotal: subtotal || 0,
        shippingCharge: shipping ?? 49,
        tax: tax || 0,
        total: grandTotal,
      });

      const data = res.data.data;
      // Handle both flat { _id, orderNumber } and nested { order: { _id } }
      return data?._id ? data : data?.order || null;
    } catch (err: any) {
      const msg =
        err.response?.data?.message || err.message || "Failed to create order";
      toast.error(msg);
      console.error("[Checkout] createInternalOrder error:", err);
      return null;
    }
  };

  // ─── Razorpay Flow ──────────────────────────────────────────────────────────
  const handleRazorpayPayment = async () => {
    setIsLoading(true);

    // 1. Create order in our DB
    const order = await createInternalOrder();
    if (!order) {
      setIsLoading(false);
      return;
    }

    // 2. Create Razorpay order on backend
    let rzpOrderId: string;
    let keyId = rzpKeyId;

    try {
      const rzpRes = await api.post("/payment/create-order", {
        amount: grandTotal,
        orderId: order._id,
        orderNumber: order.orderNumber,
      });
      rzpOrderId = rzpRes.data.data.razorpayOrderId;
      if (!keyId) keyId = rzpRes.data.data.keyId || "";
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || "Could not initialise payment gateway",
      );
      setIsLoading(false);
      return;
    }

    if (!keyId) {
      toast.error("Razorpay key not configured. Check backend .env");
      setIsLoading(false);
      return;
    }

    // 3. Load Razorpay SDK
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      toast.error(
        "Could not load Razorpay. Please check your internet connection.",
      );
      setIsLoading(false);
      return;
    }

    // 4. Open Razorpay checkout modal
    const options = {
      key: keyId,
      amount: Math.round(grandTotal * 100), // paise
      currency: "INR",
      name: "Bazaar",
      description: `Order #${order.orderNumber}`,
      image: "", // optional logo URL
      order_id: rzpOrderId,
      prefill: {
        name: user.name || "",
        email: user.email || "",
        contact: user.phone || "",
      },
      notes: {
        internalOrderId: order._id,
        orderNumber: order.orderNumber,
      },
      theme: { color: "#f95013" },

      // ─── Success handler ──────────────────────────────────
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          await api.post("/payment/verify", {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            orderId: order._id,
          });

          await fetchCart();
          setOrderSuccess(order);
          toast.success("🎉 Payment successful! Order confirmed.");
        } catch (verifyErr: any) {
          toast.error(
            verifyErr.response?.data?.message ||
              "Payment captured but verification failed. Contact support with order #" +
                order.orderNumber,
          );
          // Still show success since payment was captured
          setOrderSuccess(order);
        }
      },

      // ─── Modal close / cancel ─────────────────────────────
      modal: {
        backdropclose: false,
        escape: true,
        handleback: true,
        ondismiss: () => {
          toast(
            "Payment cancelled. Your order is saved — complete payment later.",
            { icon: "ℹ️", duration: 5000 },
          );
          // Navigate to order page so user can retry
          router.push(`/orders/${order._id}`);
          setIsLoading(false);
        },
      },
    };

    rzpRef.current = new window.Razorpay(options);

    rzpRef.current.on("payment.failed", (response: any) => {
      const desc = response.error?.description || "Payment failed";
      const code = response.error?.code || "";
      toast.error(`Payment failed: ${desc} (${code})`);
      setIsLoading(false);
    });

    rzpRef.current.open();
    setIsLoading(false); // loading ends, modal is open
  };

  // ─── Wallet Flow ────────────────────────────────────────────────────────────
  const handleWalletPayment = async () => {
    if (walletBalance < grandTotal) {
      toast.error(
        `Insufficient balance. Need ₹${grandTotal.toLocaleString()}, have ₹${walletBalance.toLocaleString()}`,
      );
      return;
    }
    setIsLoading(true);
    const order = await createInternalOrder();
    if (!order) {
      setIsLoading(false);
      return;
    }

    try {
      await api.post("/payment/wallet-pay", {
        orderId: order._id,
        amount: grandTotal,
      });
      await fetchCart();
      setOrderSuccess(order);
      toast.success("🎉 Wallet payment successful!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Wallet payment failed");
    }
    setIsLoading(false);
  };

  // ─── COD Flow ───────────────────────────────────────────────────────────────
  const handleCOD = async () => {
    setIsLoading(true);
    const order = await createInternalOrder();
    if (!order) {
      setIsLoading(false);
      return;
    }

    try {
      await api.post("/payment/cod-confirm", { orderId: order._id });
      await fetchCart();
      setOrderSuccess(order);
      toast.success("📦 Order placed! Pay on delivery.");
    } catch (err: any) {
      // Even if cod-confirm fails, order is placed — show success
      await fetchCart();
      setOrderSuccess(order);
      toast.success("📦 Order placed!");
    }
    setIsLoading(false);
  };

  const placeOrder = () => {
    if (paymentMethod === "razorpay") return handleRazorpayPayment();
    if (paymentMethod === "Wallet") return handleWalletPayment();
    return handleCOD();
  };

  // ─── Success screen ──────────────────────────────────────────────────────────
  if (orderSuccess) {
    return (
      <div className="min-h-[calc(100vh-130px)] flex items-center justify-center p-4 bg-brand-mesh">
        <div className="w-full max-w-md text-center animate-scale-in">
          <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-emerald-500" />
          </div>
          <h1 className="font-display text-3xl font-bold text-surface-900 mb-2">
            Order Placed! 🎉
          </h1>
          <p className="text-surface-500 mb-1">
            Your order is confirmed and being processed
          </p>
          <p className="font-mono font-bold text-brand-600 text-lg mb-8">
            #{orderSuccess.orderNumber}
          </p>

          <div className="card p-5 text-left mb-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-surface-500">Total</span>
              <span className="font-bold">₹{grandTotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-500">Payment</span>
              <span className="font-semibold capitalize">
                {paymentMethod === "razorpay"
                  ? "Online (Razorpay)"
                  : paymentMethod}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-500">Estimated Delivery</span>
              <span className="font-semibold text-emerald-600">
                3-7 Business Days
              </span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/orders/${orderSuccess._id}`)}
              className="flex-1 btn-primary btn-lg justify-center"
            >
              Track Order →
            </button>
            <button
              onClick={() => router.push("/products")}
              className="flex-1 btn-secondary btn-lg justify-center"
            >
              Shop More
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Checkout Form ──────────────────────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="font-display text-2xl font-bold text-surface-900 mb-6">
        Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* ─── Delivery Address ─────────────────────────────── */}
          <div className="card p-6">
            <h2 className="panel-title flex items-center gap-2 mb-5">
              <MapPin className="w-5 h-5 text-brand-500" /> Delivery Address
            </h2>

            {addresses.length > 0 && (
              <div className="space-y-3 mb-4">
                {addresses.map((addr) => (
                  <label
                    key={addr._id}
                    className={`flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      selectedAddressId === addr._id && !useNewAddress
                        ? "border-brand-500 bg-brand-50"
                        : "border-surface-200 hover:border-surface-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr._id && !useNewAddress}
                      onChange={() => {
                        setSelectedAddressId(addr._id);
                        setUseNewAddress(false);
                        setShowNewAddr(false);
                      }}
                      className="mt-0.5 accent-brand-500"
                    />
                    <div className="text-sm flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-bold text-surface-900">
                          {addr.label || "Address"}
                        </p>
                        {addr.isDefault && (
                          <span className="badge badge-brand">Default</span>
                        )}
                      </div>
                      <p className="text-surface-600">
                        {addr.street}, {addr.city}
                      </p>
                      <p className="text-surface-400">
                        {addr.state} — {addr.pincode}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {/* Add new address toggle */}
            <button
              type="button"
              onClick={() => {
                setShowNewAddr((v) => !v);
                setUseNewAddress(true);
              }}
              className={`w-full flex items-center gap-3 p-4 rounded-2xl border-2 border-dashed transition-all text-left ${
                useNewAddress
                  ? "border-brand-500 bg-brand-50"
                  : "border-surface-300 hover:border-brand-300"
              }`}
            >
              <Plus
                className={`w-5 h-5 ${useNewAddress ? "text-brand-500" : "text-surface-400"}`}
              />
              <span
                className={`text-sm font-semibold ${useNewAddress ? "text-brand-700" : "text-surface-600"}`}
              >
                Add a new delivery address
              </span>
              <ChevronDown
                className={`w-4 h-4 ml-auto text-surface-400 transition-transform ${showNewAddr ? "rotate-180" : ""}`}
              />
            </button>

            {showNewAddr && useNewAddress && (
              <div className="mt-4 grid grid-cols-2 gap-3 animate-slide-down">
                <div className="col-span-2 input-group">
                  <label className="label">Street Address *</label>
                  <input
                    value={newAddr.street}
                    onChange={(e) =>
                      setNewAddr((a) => ({ ...a, street: e.target.value }))
                    }
                    className="input"
                    placeholder="House No., Street, Area, Landmark"
                  />
                </div>
                <div className="input-group">
                  <label className="label">City *</label>
                  <input
                    value={newAddr.city}
                    onChange={(e) =>
                      setNewAddr((a) => ({ ...a, city: e.target.value }))
                    }
                    className="input"
                    placeholder="e.g. Mumbai"
                  />
                </div>
                <div className="input-group">
                  <label className="label">State *</label>
                  <select
                    value={newAddr.state}
                    onChange={(e) =>
                      setNewAddr((a) => ({ ...a, state: e.target.value }))
                    }
                    className="input"
                  >
                    <option value="">Select State</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="label">Pincode *</label>
                  <input
                    value={newAddr.pincode}
                    onChange={(e) =>
                      setNewAddr((a) => ({ ...a, pincode: e.target.value }))
                    }
                    className="input"
                    placeholder="6-digit pincode"
                    maxLength={6}
                  />
                </div>
                <div className="input-group">
                  <label className="label">Phone *</label>
                  <input
                    type="tel"
                    value={newAddr.phone}
                    onChange={(e) =>
                      setNewAddr((a) => ({ ...a, phone: e.target.value }))
                    }
                    className="input"
                    placeholder="+91 98765 43210"
                    defaultValue={user?.phone || ""}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ─── Payment Method ───────────────────────────────── */}
          <div className="card p-6">
            <h2 className="panel-title flex items-center gap-2 mb-5">
              <CreditCard className="w-5 h-5 text-brand-500" /> Payment Method
            </h2>
            <div className="space-y-3">
              {/* Razorpay */}
              <label
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "razorpay" ? "border-brand-500 bg-brand-50" : "border-surface-200 hover:border-surface-300"}`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                  className="accent-brand-500"
                />
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0 text-xl">
                  💳
                </div>
                <div className="flex-1">
                  <p className="font-bold text-surface-900 text-sm">
                    Pay Online
                  </p>
                  <p className="text-xs text-surface-400">
                    UPI, Credit/Debit Card, Net Banking via Razorpay
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-1 rounded-lg">
                    Recommended
                  </span>
                  <p className="text-xs text-surface-400 mt-1">
                    Powered by Razorpay
                  </p>
                </div>
              </label>

              {/* Wallet */}
              <label
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "Wallet" ? "border-brand-500 bg-brand-50" : "border-surface-200 hover:border-surface-300"}`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "Wallet"}
                  onChange={() => setPaymentMethod("Wallet")}
                  className="accent-brand-500"
                />
                <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0 text-xl">
                  👛
                </div>
                <div className="flex-1">
                  <p className="font-bold text-surface-900 text-sm">
                    Bazaar Wallet
                  </p>
                  <p className="text-xs text-surface-400">
                    Instant. No OTP required.
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p
                    className={`text-sm font-bold ${walletBalance >= grandTotal ? "text-emerald-600" : "text-red-500"}`}
                  >
                    ₹{walletBalance.toLocaleString()}
                  </p>
                  <p className="text-xs text-surface-400">Balance</p>
                </div>
              </label>
              {paymentMethod === "Wallet" && walletBalance < grandTotal && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 flex items-center justify-between">
                  <span>
                    ⚠️ Need ₹{(grandTotal - walletBalance).toLocaleString()}{" "}
                    more
                  </span>
                  <button
                    onClick={() => router.push("/wallet")}
                    className="text-red-700 font-bold underline"
                  >
                    Add Money →
                  </button>
                </div>
              )}

              {/* COD */}
              <label
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === "COD" ? "border-brand-500 bg-brand-50" : "border-surface-200 hover:border-surface-300"}`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="accent-brand-500"
                />
                <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0 text-xl">
                  💵
                </div>
                <div className="flex-1">
                  <p className="font-bold text-surface-900 text-sm">
                    Cash on Delivery
                  </p>
                  <p className="text-xs text-surface-400">
                    Pay in cash when your order arrives
                  </p>
                </div>
                <span className="text-xs text-amber-700 bg-amber-100 px-2 py-1 rounded-lg font-semibold flex-shrink-0">
                  +₹49 COD fee
                </span>
              </label>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-6 py-2">
            {[
              { icon: Lock, text: "SSL Encrypted" },
              { icon: Shield, text: "Secure Checkout" },
              { icon: CheckCircle, text: "100% Safe" },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-1.5 text-xs text-surface-400"
              >
                <Icon className="w-3.5 h-3.5 text-emerald-500" /> {text}
              </div>
            ))}
          </div>
        </div>

        {/* ─── Order Summary ──────────────────────────────────── */}
        <div className="card p-6 h-fit sticky top-24 space-y-5">
          <h2 className="panel-title flex items-center gap-2">
            <Truck className="w-5 h-5 text-brand-500" /> Order Summary
          </h2>

          {/* Items list */}
          <div className="max-h-52 overflow-y-auto -mx-1 px-1 space-y-3">
            {items.map((item: any) => {
              const price = item.price ?? item.product?.price ?? 0;
              return (
                <div key={item._id} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-surface-100 flex-shrink-0 overflow-hidden border border-surface-200/60">
                    {item.product?.images?.[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product.images[0]}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-surface-800 truncate">
                      {item.product?.name || "Product"}
                    </p>
                    {item.selectedVariant && (
                      <p className="text-xs text-surface-400">
                        {item.selectedVariant}
                      </p>
                    )}
                    <p className="text-xs text-surface-400">×{item.quantity}</p>
                  </div>
                  <p className="text-sm font-bold text-surface-900 flex-shrink-0">
                    ₹{(price * item.quantity).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Price breakdown */}
          <div className="border-t border-surface-100 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-surface-500">
              <span>Subtotal ({items.length} items)</span>
              <span>₹{(subtotal || 0).toLocaleString()}</span>
            </div>
            {(discount || 0) > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount</span>
                <span>-₹{(discount || 0).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-surface-500">
              <span>Shipping</span>
              <span
                className={
                  (shipping ?? 49) === 0 ? "text-emerald-600 font-semibold" : ""
                }
              >
                {(shipping ?? 49) === 0 ? "🎉 FREE" : `₹${shipping ?? 49}`}
              </span>
            </div>
            <div className="flex justify-between text-surface-500">
              <span>Tax (5%)</span>
              <span>₹{(tax || 0).toLocaleString()}</span>
            </div>
            {paymentMethod === "COD" && (
              <div className="flex justify-between text-amber-600 font-medium">
                <span>COD Fee</span>
                <span>₹49</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-surface-900 pt-2 border-t border-surface-200">
              <span>Total</span>
              <span className="text-gradient-brand text-lg">
                ₹
                {(
                  grandTotal + (paymentMethod === "COD" ? 49 : 0)
                ).toLocaleString()}
              </span>
            </div>
          </div>

          {/* CTA */}
          <button
            onClick={placeOrder}
            disabled={
              isLoading ||
              (paymentMethod === "Wallet" && walletBalance < grandTotal)
            }
            className="w-full btn-primary btn-lg justify-center shadow-glow hover:shadow-glow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: isLoading
                ? "#ea580c"
                : "linear-gradient(135deg, #f95013, #ff7133)",
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Processing...
              </>
            ) : paymentMethod === "razorpay" ? (
              <>
                <Zap className="w-5 h-5" /> Pay ₹{grandTotal.toLocaleString()} →
              </>
            ) : paymentMethod === "Wallet" ? (
              <>
                <Wallet className="w-5 h-5" /> Pay from Wallet →
              </>
            ) : (
              <>📦 Place COD Order →</>
            )}
          </button>
          <p className="text-xs text-center text-surface-400 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" /> 256-bit SSL secured checkout
          </p>
        </div>
      </div>
    </div>
  );
}
