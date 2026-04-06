'use client';
import { create } from 'zustand';
import { wishlistApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface WishlistState {
  productIds: string[];
  fetchWishlist: () => Promise<void>;
  toggle: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: [],

  fetchWishlist: async () => {
    try {
      const res = await wishlistApi.get();
      const products = res.data.data?.products || [];
      set({ productIds: products.map((p: any) => p._id || p) });
    } catch {}
  },

  toggle: async (productId) => {
    const { productIds } = get();
    const isIn = productIds.includes(productId);
    try {
      if (isIn) {
        await wishlistApi.remove(productId);
        set({ productIds: productIds.filter(id => id !== productId) });
        toast.success('Removed from wishlist');
      } else {
        await wishlistApi.add(productId);
        set({ productIds: [...productIds, productId] });
        toast.success('Added to wishlist');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  },

  isWishlisted: (productId) => get().productIds.includes(productId),
}));
