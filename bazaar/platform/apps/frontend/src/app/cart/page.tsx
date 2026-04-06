'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag, X } from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useAuthStore } from '@/store/authStore';

export default function CartPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    items, isLoading, fetchCart,
    updateItem, removeItem, clearCart,
    subtotal, shipping, tax, discount, total,
    coupon, applyCoupon, removeCoupon,
  } = useCartStore();
  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (user) fetchCart();
  }, [user]);

  if (!mounted) return null;

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <ShoppingBag className="w-16 h-16 text-gray-200 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-700 mb-2">Please sign in</h2>
        <p className="text-gray-500 mb-6">Sign in to view your cart</p>
        <Link href="/auth/login?redirect=/cart" className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl transition-colors">Sign In</Link>
      </div>
    );
  }

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      await applyCoupon(couponCode.trim());
      setCouponCode('');
    } catch {}
    setCouponLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Shopping Cart <span className="text-gray-400 font-normal text-lg">({items.length} item{items.length !== 1 ? 's' : ''})</span>
      </h1>

      {items.length === 0 ? (
        <div className="text-center py-24">
          <ShoppingBag className="w-20 h-20 text-gray-200 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 mb-6">Add products to your cart to get started</p>
          <Link href="/products" className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-6 py-3 rounded-xl transition-colors">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item: any) => {
              const product = item.product;
              const price = item.price ?? product?.price ?? 0;
              const lineTotal = price * item.quantity;
              return (
                <div key={item._id} className="bg-white rounded-2xl border border-gray-200 p-4 flex gap-4">
                  <div className="relative w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden bg-gray-50">
                    <Image
                      src={product?.images?.[0] || 'https://via.placeholder.com/96'}
                      alt={product?.name || 'Product'}
                      fill className="object-cover" unoptimized
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${product?.slug || product?._id}`}
                      className="text-sm font-semibold text-gray-900 hover:text-orange-500 transition-colors line-clamp-2">
                      {product?.name || 'Product'}
                    </Link>
                    {item.selectedVariant && <p className="text-xs text-gray-500 mt-0.5 bg-gray-100 px-2 py-0.5 rounded inline-block">{item.selectedVariant}</p>}
                    {product?.brand && <p className="text-xs text-orange-500 font-medium mt-0.5">{product.brand}</p>}

                    <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
                      {/* Quantity control */}
                      <div className="flex items-center border-2 border-gray-200 rounded-xl overflow-hidden">
                        <button
                          onClick={() => item.quantity > 1 ? updateItem(item._id, item.quantity - 1) : removeItem(item._id)}
                          className="w-9 h-9 flex items-center justify-center hover:bg-orange-50 hover:text-orange-500 transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-12 text-center font-bold text-gray-900 text-sm">{item.quantity}</span>
                        <button
                          onClick={() => updateItem(item._id, item.quantity + 1)}
                          className="w-9 h-9 flex items-center justify-center hover:bg-orange-50 hover:text-orange-500 transition-colors"
                          disabled={item.quantity >= (product?.stock || 99)}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4">
                        {/* Per unit + line total */}
                        <div className="text-right">
                          <p className="font-bold text-gray-900 text-base">₹{lineTotal.toLocaleString()}</p>
                          {item.quantity > 1 && <p className="text-xs text-gray-400">₹{price.toLocaleString()} each</p>}
                        </div>
                        <button onClick={() => removeItem(item._id)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Stock warning */}
                    {product?.stock > 0 && product.stock <= 5 && (
                      <p className="text-xs text-red-500 font-medium mt-1">⚠️ Only {product.stock} left in stock!</p>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-between items-center pt-2">
              <Link href="/products" className="text-sm text-orange-500 hover:text-orange-600 font-semibold">← Continue Shopping</Link>
              <button onClick={() => clearCart()} className="text-sm text-red-500 hover:text-red-600 flex items-center gap-1.5 font-medium">
                <Trash2 className="w-4 h-4" /> Clear Cart
              </button>
            </div>
          </div>

          {/* Order Summary */}
          <div className="space-y-4">
            {/* Coupon */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Tag className="w-4 h-4 text-orange-500" /> Coupon Code
              </h3>
              {coupon ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-green-700">{coupon} applied!</p>
                    <p className="text-xs text-green-600">Saved ₹{discount.toLocaleString()}</p>
                  </div>
                  <button onClick={() => removeCoupon()} className="text-green-600 hover:text-red-500 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={e => setCouponCode(e.target.value.toUpperCase())}
                      className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 uppercase tracking-wider font-mono"
                      placeholder="ENTER CODE"
                      onKeyDown={e => e.key === 'Enter' && handleApplyCoupon()}
                    />
                    <button onClick={handleApplyCoupon} disabled={couponLoading || !couponCode.trim()}
                      className="bg-orange-500 hover:bg-orange-600 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
                      {couponLoading ? '...' : 'Apply'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['WELCOME10', 'SAVE500', 'FESTIVE25', 'FREESHIP'].map(code => (
                      <button key={code} onClick={() => setCouponCode(code)}
                        className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2.5 py-1 rounded-full hover:bg-orange-100 font-mono font-semibold transition-colors">
                        {code}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Price breakdown */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="font-bold text-gray-900 mb-4">Price Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Price ({items.length} item{items.length !== 1 ? 's' : ''})</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600 font-semibold">
                    <span>Discount</span>
                    <span>−₹{discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charges</span>
                  <span className={shipping === 0 ? 'text-green-600 font-semibold' : ''}>
                    {shipping === 0 ? '🎉 FREE' : `₹${shipping}`}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax & Fees (5%)</span>
                  <span>₹{tax.toLocaleString()}</span>
                </div>

                {shipping > 0 && (
                  <p className="text-xs text-center text-green-600 bg-green-50 rounded-xl py-2 px-3 font-medium">
                    🚚 Add ₹{Math.max(0, 499 - subtotal).toLocaleString()} more for FREE delivery!
                  </p>
                )}

                <div className="flex justify-between font-extrabold text-base text-gray-900 pt-3 border-t-2 border-dashed border-gray-200">
                  <span>Total Amount</span>
                  <span className="text-orange-600">₹{total.toLocaleString()}</span>
                </div>

                {discount > 0 && (
                  <p className="text-green-600 text-sm text-center font-semibold bg-green-50 rounded-xl py-2">
                    🎉 You save ₹{discount.toLocaleString()} on this order!
                  </p>
                )}
              </div>

              <button onClick={() => router.push('/checkout')}
                className="w-full mt-5 bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-base">
                Proceed to Checkout <ArrowRight className="w-5 h-5" />
              </button>
              <p className="text-xs text-center text-gray-400 mt-2">🔒 Safe & Secure Payments</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
