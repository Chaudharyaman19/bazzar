"use client";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star, ShoppingCart, Zap, Eye } from "lucide-react";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";

interface Product {
  _id: string;
  name: string;
  slug: string;
  images: string[];
  price: number;
  comparePrice?: number;
  rating: number;
  totalReviews: number;
  stock: number;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  brand?: string;
  store?: { name: string; slug: string };
  soldCount?: number;
}

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCartStore();
  const { toggle, isWishlisted } = useWishlistStore();
  const { user } = useAuthStore();
  const router = useRouter();

  const discount =
    product.comparePrice && product.comparePrice > product.price
      ? Math.round(
          ((product.comparePrice - product.price) / product.comparePrice) * 100,
        )
      : 0;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push("/auth/login");
      return;
    }
    await addItem(product._id);
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      router.push("/auth/login");
      return;
    }
    await toggle(product._id);
  };

  const wishlisted = isWishlisted(product._id);
  const image =
    product.images?.[0] ||
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80";
  const rating = Math.min(5, Math.max(0, product.rating || 0));
  const fullStars = Math.floor(rating);

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="bg-surface-0 rounded-2xl border border-surface-200/60 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 overflow-hidden">
        {/* Image container */}
        <div className="relative aspect-square overflow-hidden bg-surface-50">
          <Image
            src={image}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />

          {/* Gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
            {discount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-lg shadow-sm">
                -{discount}%
              </span>
            )}
            {product.isBestSeller && (
              <span
                className="text-white text-xs font-bold px-2 py-0.5 rounded-lg shadow-sm"
                style={{
                  background: "linear-gradient(135deg, #f95013, #ff7133)",
                }}
              >
                🔥 Hot
              </span>
            )}
            {product.stock === 0 && (
              <span className="bg-surface-700/80 text-white text-xs font-bold px-2 py-0.5 rounded-lg backdrop-blur-sm">
                Sold Out
              </span>
            )}
          </div>

          {/* Wishlist */}
          <button
            onClick={handleWishlist}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all duration-200 ${
              wishlisted
                ? "bg-red-500 text-white scale-100"
                : "bg-white/90 text-surface-500 opacity-0 group-hover:opacity-100 hover:scale-110 hover:bg-white"
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? "fill-white" : ""}`} />
          </button>

          {/* Quick actions overlay */}
          {product.stock > 0 && (
            <div className="absolute bottom-3 inset-x-3 flex gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
              <button
                onClick={handleAddToCart}
                className="flex-1 flex items-center justify-center gap-1.5 text-white text-xs font-bold py-2 rounded-xl shadow-lg transition-all hover:brightness-110"
                style={{
                  background: "linear-gradient(135deg, #f95013, #ff7133)",
                }}
              >
                <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
              </button>
              <Link
                href={`/product/${product.slug}`}
                className="w-9 bg-white/90 backdrop-blur-sm text-surface-700 rounded-xl flex items-center justify-center hover:bg-white shadow-lg"
                onClick={(e) => e.stopPropagation()}
              >
                <Eye className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3.5">
          {product.brand && (
            <p className="text-xs font-bold text-brand-500 uppercase tracking-widest mb-1 truncate">
              {product.brand}
            </p>
          )}
          <h3 className="text-sm font-semibold text-surface-800 line-clamp-2 leading-snug mb-2.5 min-h-[2.5rem]">
            {product.name}
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mb-2.5">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 ${i <= fullStars ? "fill-amber-400 text-amber-400" : i - fullStars < 1 && i > fullStars ? "fill-amber-200 text-amber-200" : "fill-surface-200 text-surface-200"}`}
                />
              ))}
            </div>
            <span className="text-xs text-surface-400 font-medium">
              ({product.totalReviews?.toLocaleString() || 0})
            </span>
          </div>

          {/* Price */}
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-surface-900">
                ₹{product.price?.toLocaleString()}
              </span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-xs text-surface-400 line-through">
                  ₹{product.comparePrice?.toLocaleString()}
                </span>
              )}
            </div>
            {product.soldCount && product.soldCount > 100 && (
              <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-0.5">
                <Zap className="w-2.5 h-2.5" />
                {product.soldCount > 1000
                  ? `${(product.soldCount / 1000).toFixed(1)}k`
                  : product.soldCount}{" "}
                sold
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
