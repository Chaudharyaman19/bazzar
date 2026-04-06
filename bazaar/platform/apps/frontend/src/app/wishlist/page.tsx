'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Heart, ShoppingCart, Trash2, Loader2 } from 'lucide-react';
import { wishlistApi } from '@/lib/api';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function WishlistPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { addItem } = useCartStore();
  const { fetchWishlist } = useWishlistStore();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login?redirect=/wishlist'); return; }
    wishlistApi.get().then(res => {
      setProducts(res.data.data?.products || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  if (!mounted) return null;
  if (!user) return null;

  const removeFromWishlist = async (productId: string) => {
    try {
      await wishlistApi.remove(productId);
      setProducts(prev => prev.filter((p: any) => p._id !== productId));
      fetchWishlist();
      toast.success('Removed from wishlist');
    } catch { toast.error('Failed to remove'); }
  };

  const moveToCart = async (productId: string) => {
    await addItem(productId);
    await removeFromWishlist(productId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Heart className="w-6 h-6 text-red-500 fill-red-500" /> My Wishlist
        {products.length > 0 && <span className="text-lg font-normal text-gray-500">({products.length} items)</span>}
      </h1>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <Heart className="w-20 h-20 text-gray-200 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-700 mb-2">Your wishlist is empty</h2>
          <p className="text-gray-500 mb-6">Save items you love for later</p>
          <Link href="/products" className="btn-primary">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {products.map((product: any) => {
            const discount = product.comparePrice ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100) : 0;
            return (
              <div key={product._id} className="card group relative">
                <Link href={`/product/${product.slug}`}>
                  <div className="relative aspect-square bg-gray-50 overflow-hidden">
                    <Image src={product.images?.[0] || 'https://via.placeholder.com/200'} alt={product.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" unoptimized />
                    {discount > 0 && <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-md">-{discount}%</span>}
                    {product.stock === 0 && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="bg-white text-gray-800 font-bold text-xs px-3 py-1.5 rounded-lg">Out of Stock</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    {product.brand && <p className="text-xs text-orange-500 font-medium mb-0.5 uppercase">{product.brand}</p>}
                    <h3 className="text-sm font-medium text-gray-800 line-clamp-2 mb-2">{product.name}</h3>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-gray-900">₹{product.price?.toLocaleString()}</span>
                      {product.comparePrice && <span className="text-xs text-gray-400 line-through">₹{product.comparePrice?.toLocaleString()}</span>}
                    </div>
                  </div>
                </Link>
                <div className="px-3 pb-3 flex gap-2">
                  <button
                    onClick={() => moveToCart(product._id)}
                    disabled={product.stock === 0}
                    className="flex-1 text-xs btn-primary py-2 flex items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
                  </button>
                  <button
                    onClick={() => removeFromWishlist(product._id)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
