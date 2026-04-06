'use client';
import { create } from 'zustand';
import { cartApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface CartItem {
  _id: string;
  product: {
    _id: string;
    name: string;
    slug?: string;
    images: string[];
    price: number;
    comparePrice?: number;
    stock: number;
    status: string;
    brand?: string;
  };
  quantity: number;
  price: number;
  selectedVariant?: string;
  store?: any;
}

interface CartTotals {
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  itemCount: number;
}

interface CartState extends CartTotals {
  items: CartItem[];
  isLoading: boolean;
  isOpen: boolean;
  coupon: string | null;
  fetchCart: () => Promise<void>;
  addItem: (productId: string, quantity?: number, variant?: string) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  openCart: () => void;
  closeCart: () => void;
  // Legacy helpers kept for backward compat
  total: () => number;
  itemCount: () => number;
}

function parseCartResponse(data: any): Partial<CartState> {
  const items = data?.items || [];
  // Server sends computed totals; fall back to client calc if missing
  const subtotal = data?.subtotal ?? items.reduce((s: number, i: any) => s + (i.price ?? i.product?.price ?? 0) * i.quantity, 0);
  const shipping = data?.shipping ?? (subtotal > 499 ? 0 : 49);
  const tax = data?.tax ?? Math.round(subtotal * 0.05);
  const discount = data?.discount ?? 0;
  const total = data?.total ?? subtotal + shipping + tax - discount;
  const itemCount = data?.itemCount ?? items.reduce((s: number, i: any) => s + i.quantity, 0);
  return { items, subtotal, shipping, tax, discount, total, itemCount, coupon: data?.coupon || null };
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isLoading: false,
  isOpen: false,
  subtotal: 0,
  shipping: 49,
  tax: 0,
  discount: 0,
  total: 0,
  itemCount: 0,
  coupon: null,

  fetchCart: async () => {
    try {
      set({ isLoading: true });
      const res = await cartApi.get();
      set({ ...parseCartResponse(res.data.data), isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  addItem: async (productId, quantity = 1, variant) => {
    try {
      const res = await cartApi.addItem({ product: productId, quantity, selectedVariant: variant });
      set(parseCartResponse(res.data.data));
      toast.success(`Added to cart (×${quantity})`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Could not add to cart');
    }
  },

  updateItem: async (itemId, quantity) => {
    try {
      const res = await cartApi.updateItem(itemId, quantity);
      set(parseCartResponse(res.data.data));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  },

  removeItem: async (itemId) => {
    try {
      const res = await cartApi.removeItem(itemId);
      set(parseCartResponse(res.data.data));
      toast.success('Item removed');
    } catch {
      toast.error('Could not remove item');
    }
  },

  clearCart: async () => {
    try {
      await cartApi.clear();
      set({ items: [], subtotal: 0, shipping: 49, tax: 0, discount: 0, total: 0, itemCount: 0, coupon: null });
    } catch {}
  },

  applyCoupon: async (code: string) => {
    try {
      const { api } = await import('@/lib/api');
      const res = await api.post('/cart/coupon', { code });
      set(parseCartResponse(res.data.data));
      toast.success(`Coupon applied! Saved ₹${res.data.data?.discount || 0}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Invalid coupon');
      throw err;
    }
  },

  removeCoupon: async () => {
    try {
      const { api } = await import('@/lib/api');
      const res = await api.delete('/cart/coupon');
      set(parseCartResponse(res.data.data));
      toast.success('Coupon removed');
    } catch {}
  },

  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),

  // Legacy compatibility
  total: () => get().total,
  itemCount: () => get().itemCount,
}));
