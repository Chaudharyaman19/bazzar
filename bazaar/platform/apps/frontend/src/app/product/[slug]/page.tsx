'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Star, ShoppingCart, Heart, Truck, RefreshCw, Shield, ChevronRight, Minus, Plus, Zap, Package } from 'lucide-react';
import { productApi, reviewApi } from '@/lib/api';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { addItem } = useCartStore();
  const { toggle, isWishlisted } = useWishlistStore();
  const { user } = useAuthStore();

  const [product, setProduct] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<'description' | 'reviews' | 'specs'>('description');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await productApi.getBySlug(slug);
        setProduct(res.data.data);
        const rev = await reviewApi.getProductReviews(res.data.data._id, { limit: 10 });
        setReviews(rev.data.data?.reviews || []);
      } catch { toast.error('Product not found'); router.push('/products'); }
      setLoading(false);
    };
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="skeleton aspect-square rounded-2xl" />
            <div className="grid grid-cols-4 gap-2">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton aspect-square rounded-lg" />)}
            </div>
          </div>
          <div className="space-y-4">
            <div className="skeleton h-8 w-3/4" />
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-10 w-1/3" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : 0;

  const handleAddToCart = async () => {
    if (!user) { router.push('/auth/login'); return; }
    const variant = Object.entries(selectedVariants).map(([k, v]) => `${k}: ${v}`).join(', ');
    await addItem(product._id, quantity, variant || undefined);
  };

  const handleBuyNow = async () => {
    if (!user) { router.push('/auth/login'); return; }
    const variant = Object.entries(selectedVariants).map(([k, v]) => `${k}: ${v}`).join(', ');
    await addItem(product._id, quantity, variant || undefined);
    router.push('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link href="/" className="hover:text-orange-500">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-orange-500">Products</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-900 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Images */}
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-gray-50 mb-3">
            <Image
              src={product.images?.[selectedImage] || 'https://via.placeholder.com/600'}
              alt={product.name}
              fill
              className="object-contain p-4"
              unoptimized
            />
            {discount > 0 && (
              <span className="absolute top-4 left-4 bg-red-500 text-white font-bold text-sm px-3 py-1 rounded-lg">
                -{discount}% OFF
              </span>
            )}
            <button
              onClick={() => toggle(product._id)}
              className="absolute top-4 right-4 w-10 h-10 bg-white rounded-full shadow flex items-center justify-center hover:scale-110 transition-transform"
            >
              <Heart className={`w-5 h-5 ${isWishlisted(product._id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
            </button>
          </div>
          {product.images?.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {product.images.map((img: string, i: number) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${i === selectedImage ? 'border-orange-500' : 'border-gray-100 hover:border-gray-300'}`}
                >
                  <Image src={img} alt={`View ${i + 1}`} width={80} height={80} className="w-full h-full object-cover" unoptimized />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-5">
          {product.brand && <p className="text-sm text-orange-500 font-semibold uppercase tracking-wide">{product.brand}</p>}
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-snug">{product.name}</h1>

          {/* Rating */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 bg-green-600 text-white px-2.5 py-1 rounded-lg text-sm font-bold">
              {product.rating?.toFixed(1)} <Star className="w-3.5 h-3.5 fill-white" />
            </div>
            <span className="text-sm text-gray-500">{product.totalReviews?.toLocaleString()} reviews</span>
            {product.soldCount > 0 && (
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-orange-500" /> {product.soldCount?.toLocaleString()} sold
              </span>
            )}
          </div>

          {/* Price */}
          <div className="bg-orange-50 rounded-xl p-4">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-gray-900">₹{product.price?.toLocaleString()}</span>
              {product.comparePrice && product.comparePrice > product.price && (
                <>
                  <span className="text-lg text-gray-400 line-through">₹{product.comparePrice?.toLocaleString()}</span>
                  <span className="text-green-600 font-bold text-sm bg-green-100 px-2 py-0.5 rounded">
                    Save ₹{(product.comparePrice - product.price).toLocaleString()}
                  </span>
                </>
              )}
            </div>
            {product.price >= 3000 && (
              <p className="text-xs text-gray-500 mt-1">EMI available from ₹{Math.round(product.price / 12).toLocaleString()}/month</p>
            )}
          </div>

          {/* Variants */}
          {product.variants?.map((variant: any) => (
            <div key={variant.name}>
              <p className="text-sm font-semibold text-gray-700 mb-2">{variant.name}: <span className="text-orange-600">{selectedVariants[variant.name] || 'Select'}</span></p>
              <div className="flex flex-wrap gap-2">
                {variant.options?.map((opt: string) => (
                  <button
                    key={opt}
                    onClick={() => setSelectedVariants(v => ({ ...v, [variant.name]: opt }))}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                      selectedVariants[variant.name] === opt
                        ? 'border-orange-500 bg-orange-50 text-orange-600'
                        : 'border-gray-200 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Stock status */}
          {product.stock > 0 ? (
            <p className="text-sm text-green-600 font-medium flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              {product.stock < 10 ? `Only ${product.stock} left!` : 'In Stock'}
            </p>
          ) : (
            <p className="text-sm text-red-500 font-medium">Out of Stock</p>
          )}

          {/* Quantity + Actions */}
          {product.stock > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 transition-colors">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-bold text-gray-900">{quantity}</span>
                  <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button onClick={() => toggle(product._id)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-500 transition-colors">
                  <Heart className={`w-5 h-5 ${isWishlisted(product._id) ? 'fill-red-500 text-red-500' : ''}`} />
                  Wishlist
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={handleAddToCart} className="btn-outline flex items-center justify-center gap-2 py-3">
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </button>
                <button onClick={handleBuyNow} className="btn-primary flex items-center justify-center gap-2 py-3">
                  <Zap className="w-4 h-4" /> Buy Now
                </button>
              </div>
            </div>
          )}

          {/* Delivery info */}
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
            {[
              { icon: Truck, text: 'Free Delivery above ₹499' },
              { icon: RefreshCw, text: '30-day Returns' },
              { icon: Shield, text: 'Secure Payment' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex flex-col items-center gap-1.5 text-center p-3 rounded-xl bg-gray-50">
                <Icon className="w-5 h-5 text-orange-500" />
                <p className="text-xs text-gray-600 leading-tight">{text}</p>
              </div>
            ))}
          </div>

          {/* Store info */}
          {product.store && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="text-xs text-gray-500">Sold by</p>
                <Link href={`/store/${product.store.slug}`} className="text-sm font-semibold text-orange-600 hover:underline">
                  {product.store.name}
                </Link>
              </div>
              <div className="flex items-center gap-1 bg-green-100 text-green-700 px-2 py-1 rounded-lg text-xs font-bold">
                {product.store.rating?.toFixed(1)} <Star className="w-3 h-3 fill-current" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Description / Specs / Reviews */}
      <div className="mt-10">
        <div className="flex border-b border-gray-200">
          {(['description', 'specs', 'reviews'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-6 py-3 text-sm font-semibold capitalize transition-colors ${
                tab === t ? 'border-b-2 border-orange-500 text-orange-600' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t} {t === 'reviews' && `(${reviews.length})`}
            </button>
          ))}
        </div>

        <div className="py-6">
          {tab === 'description' && (
            <div className="prose max-w-none text-gray-700 text-sm leading-relaxed whitespace-pre-line">
              {product.description || product.shortDescription || 'No description available.'}
            </div>
          )}

          {tab === 'specs' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {product.attributes?.map((attr: any, i: number) => (
                <div key={i} className="flex justify-between p-3 rounded-lg bg-gray-50 text-sm">
                  <span className="text-gray-500 font-medium">{attr.name}</span>
                  <span className="text-gray-900 font-semibold">{attr.value}</span>
                </div>
              ))}
              {product.weight && (
                <div className="flex justify-between p-3 rounded-lg bg-gray-50 text-sm">
                  <span className="text-gray-500 font-medium">Weight</span>
                  <span className="text-gray-900 font-semibold">{product.weight} kg</span>
                </div>
              )}
              {product.warranty && (
                <div className="flex justify-between p-3 rounded-lg bg-gray-50 text-sm">
                  <span className="text-gray-500 font-medium">Warranty</span>
                  <span className="text-gray-900 font-semibold">{product.warranty}</span>
                </div>
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-gray-500 text-sm">No reviews yet. Be the first to review!</p>
              ) : (
                reviews.map((review: any) => (
                  <div key={review._id} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{review.user?.name || 'Customer'}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                          {[1,2,3,4,5].map(i => (
                            <Star key={i} className={`w-3.5 h-3.5 ${i <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</p>
                        {review.isVerifiedPurchase && <span className="badge badge-green text-xs mt-1">Verified Purchase</span>}
                      </div>
                    </div>
                    {review.title && <p className="text-sm font-semibold text-gray-800 mb-1">{review.title}</p>}
                    <p className="text-sm text-gray-700">{review.content}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
