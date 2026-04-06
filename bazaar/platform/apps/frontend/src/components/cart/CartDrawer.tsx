"use client";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useAuthStore } from "@/store/authStore";

export default function CartDrawer() {
  const {
    items,
    isOpen,
    isLoading,
    closeCart,
    updateItem,
    removeItem,
    subtotal: cartSubtotal, // Rename to avoid conflict
    shipping: cartShipping,
    tax: cartTax,
    discount: cartDiscount,
  } = useCartStore();

  const { user } = useAuthStore();

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Calculate totals manually
  const calculateSubtotal = () => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((total, item) => {
      const price = item.price ?? item.product?.price ?? 0;
      return total + price * (item.quantity || 1);
    }, 0);
  };

  const calculateItemCount = () => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((total, item) => total + (item.quantity || 1), 0);
  };

  const cartTotal = cartSubtotal || calculateSubtotal();
  const shipping = cartShipping ?? (cartTotal > 499 ? 0 : 49);
  const tax = cartTax || Math.round(cartTotal * 0.05);
  const discount = cartDiscount || 0;
  const grandTotal = cartTotal - discount + shipping + tax;
  const count = calculateItemCount();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closeCart}
      />
      <div className="relative w-full max-w-[420px] bg-surface-0 h-full flex flex-col shadow-float animate-slide-down">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-surface-100">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: "linear-gradient(135deg, #f95013, #ff7133)",
              }}
            >
              <ShoppingCart className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-surface-900">
                Your Cart
              </h2>
              {count > 0 && (
                <p className="text-xs text-surface-400">
                  {count} item{count !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>
          <button onClick={closeCart} className="btn-icon btn-ghost">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="skeleton w-20 h-20 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="skeleton h-3 w-3/4 rounded" />
                    <div className="skeleton h-3 w-1/2 rounded" />
                    <div className="skeleton h-8 w-28 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-24 h-24 bg-surface-100 rounded-3xl flex items-center justify-center text-4xl mb-5">
                🛒
              </div>
              <h3 className="font-display text-lg font-bold text-surface-700 mb-2">
                Your cart is empty
              </h3>
              <p className="text-sm text-surface-400 mb-6">
                Discover amazing products and add them here
              </p>
              <Link
                href="/products"
                onClick={closeCart}
                className="btn-primary"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item: any) => {
                const product = item.product;
                const price = item.price ?? product?.price ?? 0;
                const image =
                  product?.images?.[0] ||
                  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80";
                return (
                  <div
                    key={item._id}
                    className="flex gap-4 p-4 bg-surface-50 rounded-2xl hover:bg-surface-100/60 transition-colors group"
                  >
                    <div className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden bg-surface-0 border border-surface-200/60">
                      <Image
                        src={image}
                        alt={product?.name || "Product"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${product?.slug || product?._id || ""}`}
                        onClick={closeCart}
                        className="text-sm font-semibold text-surface-800 hover:text-brand-600 transition-colors line-clamp-2"
                      >
                        {product?.name || "Product"}
                      </Link>
                      {item.selectedVariant && (
                        <p className="text-xs text-surface-400 mt-0.5 bg-surface-200/60 px-2 py-0.5 rounded-md inline-block">
                          {item.selectedVariant}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="flex items-center bg-surface-0 border border-surface-200 rounded-xl overflow-hidden shadow-sm">
                          <button
                            onClick={() =>
                              item.quantity > 1
                                ? updateItem(item._id, item.quantity - 1)
                                : removeItem(item._id)
                            }
                            className="w-7 h-7 flex items-center justify-center text-surface-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-sm font-bold text-surface-900">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateItem(item._id, item.quantity + 1)
                            }
                            className="w-7 h-7 flex items-center justify-center text-surface-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            disabled={item.quantity >= (product?.stock || 99)}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <p className="text-sm font-bold text-surface-900">
                              ₹{(price * item.quantity).toLocaleString()}
                            </p>
                            {item.quantity > 1 && (
                              <p className="text-xs text-surface-400">
                                ₹{price.toLocaleString()} each
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removeItem(item._id)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-surface-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-surface-100 p-6 space-y-4 bg-surface-0">
            {/* Price breakdown */}
            <div className="bg-surface-50 rounded-2xl p-4 space-y-2">
              <div className="flex justify-between text-sm text-surface-500">
                <span>Subtotal</span>
                <span>₹{cartTotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-₹{discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm text-surface-500">
                <span>Shipping</span>
                <span
                  className={
                    shipping === 0 ? "text-emerald-600 font-semibold" : ""
                  }
                >
                  {shipping === 0 ? "🎉 FREE" : `₹${shipping}`}
                </span>
              </div>
              {shipping > 0 && (
                <p className="text-xs text-brand-600 font-medium text-center">
                  Add ₹{(499 - cartTotal).toLocaleString()} more for free
                  shipping!
                </p>
              )}
              <div className="border-t border-surface-200 pt-2 flex justify-between font-bold text-surface-900">
                <span>Total</span>
                <span className="text-gradient-brand text-base">
                  ₹{grandTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* CTA buttons */}
            {user ? (
              <Link
                href="/checkout"
                onClick={closeCart}
                className="flex items-center justify-center gap-2 w-full font-bold py-4 rounded-2xl text-white hover:brightness-110 transition-all shadow-glow hover:shadow-glow-lg"
                style={{
                  background: "linear-gradient(135deg, #f95013, #ff7133)",
                }}
              >
                Checkout → ₹{grandTotal.toLocaleString()}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/auth/login"
                onClick={closeCart}
                className="btn-primary w-full py-4"
              >
                Sign In to Checkout
              </Link>
            )}
            <Link
              href="/cart"
              onClick={closeCart}
              className="btn-secondary w-full text-center block py-3 text-sm"
            >
              View Full Cart
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
