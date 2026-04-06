"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronRight,
  Shield,
  Truck,
  RefreshCw,
  Headphones,
  TrendingUp,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { productApi } from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";

const BANNERS = [
  {
    title: "The Big Billion Sale",
    subtitle: "Up to 80% off on Electronics, Fashion & Home",
    badge: "🎉 Limited Time",
    cta: "Shop Now",
    href: "/products",
    gradient: "from-[#1a0a00] via-[#3d1a00] to-[#c2240a]",
    accent: "#ff7133",
    img: "https://images.unsplash.com/photo-1607083206968-13611e3d76db?w=900&q=80",
  },
  {
    title: "iPhone 15 Pro Max",
    subtitle: "A17 Pro chip, Titanium design. Starting ₹1,59,900",
    badge: "🍎 Just Arrived",
    cta: "Explore Now",
    href: "/category/electronics",
    gradient: "from-[#0a0a14] via-[#141428] to-[#1e1e3a]",
    accent: "#818cf8",
    img: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=900&q=80",
  },
  {
    title: "Fashion Week Finds",
    subtitle: "Latest trends from top brands at unbeatable prices",
    badge: "✨ New Season",
    cta: "Browse Styles",
    href: "/category/fashion",
    gradient: "from-[#0d0d12] via-[#1a0d22] to-[#2d1040]",
    accent: "#c084fc",
    img: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900&q=80",
  },
];

const CATEGORIES = [
  {
    name: "Electronics",
    slug: "electronics",
    icon: "💻",
    bg: "from-blue-50 to-blue-100",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  {
    name: "Fashion",
    slug: "fashion",
    icon: "👗",
    bg: "from-pink-50 to-pink-100",
    text: "text-pink-700",
    border: "border-pink-200",
  },
  {
    name: "Home & Living",
    slug: "home-living",
    icon: "🏠",
    bg: "from-amber-50 to-amber-100",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  {
    name: "Books",
    slug: "books-media",
    icon: "📚",
    bg: "from-emerald-50 to-emerald-100",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  {
    name: "Sports",
    slug: "sports-fitness",
    icon: "⚽",
    bg: "from-orange-50 to-orange-100",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  {
    name: "Beauty",
    slug: "beauty-health",
    icon: "💄",
    bg: "from-violet-50 to-violet-100",
    text: "text-violet-700",
    border: "border-violet-200",
  },
  {
    name: "Toys & Baby",
    slug: "toys-baby",
    icon: "🧸",
    bg: "from-red-50 to-red-100",
    text: "text-red-700",
    border: "border-red-200",
  },
  {
    name: "Grocery",
    slug: "grocery-gourmet",
    icon: "🛒",
    bg: "from-teal-50 to-teal-100",
    text: "text-teal-700",
    border: "border-teal-200",
  },
];

const FEATURES = [
  {
    icon: Truck,
    title: "Free Shipping",
    desc: "On all orders above ₹499",
    color: "text-blue-500",
    bg: "bg-blue-50",
  },
  {
    icon: RefreshCw,
    title: "Easy Returns",
    desc: "30-day no-questions-asked",
    color: "text-emerald-500",
    bg: "bg-emerald-50",
  },
  {
    icon: Shield,
    title: "Secure Payments",
    desc: "100% safe & encrypted",
    color: "text-brand-500",
    bg: "bg-brand-50",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    desc: "We're always here for you",
    color: "text-violet-500",
    bg: "bg-violet-50",
  },
];

const STATS = [
  { value: "10M+", label: "Happy Customers", icon: "😊" },
  { value: "50K+", label: "Products Listed", icon: "📦" },
  { value: "5K+", label: "Verified Sellers", icon: "🏪" },
  { value: "4.8★", label: "Average Rating", icon: "⭐" },
];

function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
      {[...Array(count)].map((_, i) => (
        <div
          key={i}
          className="bg-surface-0 rounded-2xl border border-surface-200/60 overflow-hidden"
        >
          <div className="skeleton aspect-square" />
          <div className="p-3.5 space-y-2">
            <div className="skeleton h-3 w-1/3 rounded" />
            <div className="skeleton h-4 w-full rounded" />
            <div className="skeleton h-4 w-2/3 rounded" />
            <div className="skeleton h-5 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomePage() {
  const [featured, setFeatured] = useState<any[]>([]);
  const [bestSellers, setBestSellers] = useState<any[]>([]);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [featRes, bsRes] = await Promise.all([
          productApi.getFeatured(),
          productApi.getBestSellers(),
        ]);
        setFeatured(featRes.data.data?.products?.slice(0, 8) || []);
        setBestSellers(bsRes.data.data?.products?.slice(0, 8) || []);
      } catch {}
      setLoading(false);
    };
    load();
    const t = setInterval(
      () => setBannerIdx((i) => (i + 1) % BANNERS.length),
      6000,
    );
    return () => clearInterval(t);
  }, []);

  const banner = BANNERS[bannerIdx];

  return (
    <div className="bg-brand-mesh">
      {/* ─── Hero ─────────────────────────────────────────── */}
      <section
        className={`relative overflow-hidden bg-gradient-to-br ${banner.gradient} min-h-[480px] md:min-h-[520px]`}
      >
        {/* Background image */}
        <div className="absolute inset-0">
          <Image
            src={banner.img}
            alt=""
            fill
            className="object-cover opacity-900"
            unoptimized
          />
          <div
            className={`absolute inset-0 bg-gradient-to-br ${banner.gradient} opacity-85`}
          />
        </div>

        {/* Decorative shapes */}
        <div
          className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: banner.accent }}
        />
        <div
          className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full opacity-5 blur-3xl"
          style={{ background: banner.accent }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24 flex items-center justify-between gap-8">
          <div className="text-white max-w-xl animate-slide-up">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest mb-4 opacity-80 border border-white/20 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full">
              {banner.badge}
            </span>
            <h1
              className="font-display text-4xl md:text-6xl font-bold leading-tight mb-4"
              style={{ textShadow: "0 2px 20px rgba(0,0,0,0.3)" }}
            >
              {banner.title}
            </h1>
            <p className="text-white/75 text-lg md:text-xl mb-8 leading-relaxed">
              {banner.subtitle}
            </p>
            <div className="flex items-center gap-3">
              <Link
                href={banner.href}
                className="inline-flex items-center gap-2 font-bold px-7 py-3.5 rounded-2xl text-surface-900 hover:brightness-105 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                style={{
                  background: "linear-gradient(135deg, #ffffff, #f0f0f0)",
                }}
              >
                {banner.cta} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/products"
                className="text-white/70 hover:text-white text-sm font-semibold transition-colors flex items-center gap-1.5"
              >
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="hidden md:block relative w-72 h-72 flex-shrink-0">
            <div className="w-full h-full rounded-3xl overflow-hidden shadow-float border-2 border-white/10">
              <Image
                src={banner.img}
                alt={banner.title}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          </div>
        </div>

        {/* Banner dots */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
          {BANNERS.map((_, i) => (
            <button
              key={i}
              onClick={() => setBannerIdx(i)}
              className={`transition-all duration-300 rounded-full ${i === bannerIdx ? "w-6 h-2 bg-white" : "w-2 h-2 bg-white/40 hover:bg-white/60"}`}
            />
          ))}
        </div>
      </section>

      {/* ─── Features strip ───────────────────────────────── */}
      <section className="bg-surface-0 border-b border-surface-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {FEATURES.map(({ icon: Icon, title, desc, color, bg }) => (
              <div key={title} className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-2xl ${bg} flex items-center justify-center flex-shrink-0`}
                >
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-surface-900">{title}</p>
                  <p className="text-xs text-surface-500 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* ─── Categories ─────────────────────────────────── */}
        <section className="py-12">
          <div className="flex items-center justify-between mb-7">
            <div>
              <h2 className="section-title">Shop by Category</h2>
              <p className="section-subtitle">
                Explore millions of products across every category
              </p>
            </div>
            <Link
              href="/products"
              className="text-sm font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1.5 transition-colors"
            >
              All Categories <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-3">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className={`group flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-gradient-to-b ${cat.bg} border ${cat.border}/40 hover:shadow-md hover:-translate-y-1 transition-all duration-300`}
              >
                <span className="text-3xl group-hover:scale-110 transition-transform duration-300">
                  {cat.icon}
                </span>
                <span
                  className={`text-xs font-bold ${cat.text} text-center leading-tight`}
                >
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ─── Featured Products ───────────────────────────── */}
        <section className="py-8">
          <div className="flex items-end justify-between mb-7">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-brand-500" />
                <h2 className="section-title">Featured Products</h2>
              </div>
              <p className="section-subtitle">Hand-picked by our team</p>
            </div>
            <Link
              href="/products?sort=featured"
              className="btn-secondary btn-sm"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <SkeletonGrid />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {featured.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* ─── Mid CTA Banner ─────────────────────────────── */}
        <section className="py-8">
          <div
            className="rounded-3xl overflow-hidden relative"
            style={{ background: "linear-gradient(135deg, #1a0a00, #c2240a)" }}
          >
            <div
              className="absolute inset-0 opacity-5"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 50%, white 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="relative px-8 py-12 md:py-14 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-white text-center md:text-left">
                <p className="text-brand-300 font-bold text-sm uppercase tracking-widest mb-2">
                  Become a Seller
                </p>
                <h3 className="font-display text-3xl md:text-4xl font-bold mb-3">
                  Sell on Bazaar
                </h3>
                <p className="text-white/70 max-w-md">
                  Reach 10M+ buyers across India. Zero listing fees. Start
                  selling in minutes.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <Link
                  href="/auth/register?role=SELLER"
                  className="inline-flex items-center justify-center gap-2 font-bold px-7 py-3.5 rounded-2xl text-surface-900 bg-white hover:bg-brand-50 transition-all shadow-lg hover:-translate-y-0.5"
                >
                  Start Selling Free <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/products"
                  className="inline-flex items-center justify-center gap-2 font-semibold px-6 py-3.5 rounded-2xl text-white border border-white/30 hover:bg-white/10 transition-all"
                >
                  Browse Store
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Best Sellers ────────────────────────────────── */}
        <section className="py-8">
          <div className="flex items-end justify-between mb-7">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                <h2 className="section-title">Best Sellers</h2>
              </div>
              <p className="section-subtitle">Most loved by our customers</p>
            </div>
            <Link
              href="/products?sort=popular"
              className="btn-secondary btn-sm"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <SkeletonGrid />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {bestSellers.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* ─── Stats ───────────────────────────────────────── */}
        <section className="py-12">
          <div className="bg-surface-0 rounded-3xl border border-surface-200/60 shadow-card overflow-hidden">
            <div className="p-8 md:p-12">
              <div className="text-center mb-10">
                <h2 className="font-display text-3xl font-bold text-surface-900 mb-2">
                  Trusted by Millions
                </h2>
                <p className="text-surface-500">
                  India's fastest growing marketplace
                </p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {STATS.map((stat) => (
                  <div key={stat.label} className="text-center group">
                    <div className="w-14 h-14 bg-brand-50 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-3 group-hover:scale-110 transition-transform">
                      {stat.icon}
                    </div>
                    <p className="text-gradient-brand font-display text-3xl font-bold mb-1">
                      {stat.value}
                    </p>
                    <p className="text-sm text-surface-500 font-medium">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
