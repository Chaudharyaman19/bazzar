"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  ShoppingCart,
  Search,
  Heart,
  User,
  Menu,
  X,
  ChevronDown,
  Package,
  LogOut,
  LayoutDashboard,
  Store,
  ShoppingBag,
  Wallet,
  Bell,
  Sparkles,
  Home,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import toast from "react-hot-toast";

const CATEGORIES = [
  { name: "Electronics", slug: "electronics", icon: "💻", color: "#3b82f6" },
  { name: "Fashion", slug: "fashion", icon: "👗", color: "#ec4899" },
  { name: "Home & Living", slug: "home-living", icon: "🏠", color: "#f59e0b" },
  { name: "Books", slug: "books-media", icon: "📚", color: "#10b981" },
  { name: "Sports", slug: "sports-fitness", icon: "⚽", color: "#f97316" },
  { name: "Beauty", slug: "beauty-health", icon: "💄", color: "#8b5cf6" },
  { name: "Toys & Baby", slug: "toys-baby", icon: "🧸", color: "#ef4444" },
  { name: "Grocery", slug: "grocery-gourmet", icon: "🛒", color: "#14b8a6" },
  { name: "Automotive", slug: "automotive", icon: "🚗", color: "#64748b" },
  { name: "Pets", slug: "pet-supplies", icon: "🐾", color: "#a16207" },
];

const POPULAR_SEARCHES = [
  "iPhone 15",
  "Nike Shoes",
  "Wireless Headphones",
  "Organic Foods",
  "Yoga Mat",
];

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { items, openCart } = useCartStore(); // Get items array instead of itemCount
  const { productIds } = useWishlistStore();

  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      )
        setUserMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node))
        setSearchFocused(false);
      if (catRef.current && !catRef.current.contains(e.target as Node))
        setCatMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close mobile on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Helper function to calculate cart count
  const getCartItemCount = useCallback(() => {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((total, item) => total + (item.quantity || 0), 0);
  }, [items]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/products?search=${encodeURIComponent(query.trim())}`);
      setQuery("");
      setSearchFocused(false);
    }
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    toast.success("See you soon!");
    router.push("/");
  };

  const cartCount = mounted ? getCartItemCount() : 0;
  const wishCount = mounted ? productIds.length : 0;

  const UserAvatar = () => (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
      style={{ background: "linear-gradient(135deg, #f95013, #ff7133)" }}
    >
      {user?.name?.charAt(0).toUpperCase()}
    </div>
  );

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-surface-900 text-surface-200 text-xs py-2 text-center hidden md:block">
        <span>🎉 Free shipping above ₹499</span>
        <span className="mx-3 opacity-30">|</span>
        <span>
          Use <span className="text-brand-400 font-bold">WELCOME10</span> for
          10% off
        </span>
        <span className="mx-3 opacity-30">|</span>
        <span>⚡ Same-day delivery in select cities</span>
      </div>

      <header
        className={`bg-surface-0 sticky top-0 z-50 transition-shadow duration-300 ${scrolled ? "shadow-float border-b border-surface-200/60" : ""}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center h-16 gap-4">
            {/* Logo */}
            <Link
              href="/"
              className="flex-shrink-0 flex items-center gap-1.5 group"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, #f95013, #ff7133)",
                }}
              >
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-display font-bold text-surface-900 group-hover:text-brand-600 transition-colors">
                bazaar
              </span>
            </Link>

            {/* Categories menu */}
            <div ref={catRef} className="hidden lg:block relative">
              <button
                onMouseEnter={() => setCatMenuOpen(true)}
                onFocus={() => setCatMenuOpen(true)}
                className="flex items-center gap-1.5 text-sm font-semibold text-surface-600 hover:text-brand-600 transition-colors py-5 px-1"
              >
                <Menu className="w-4 h-4" />
                Categories
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${catMenuOpen ? "rotate-180" : ""}`}
                />
              </button>
              {catMenuOpen && (
                <div
                  onMouseLeave={() => setCatMenuOpen(false)}
                  className="absolute top-full left-0 w-72 bg-surface-0 rounded-2xl shadow-float border border-surface-200/60 py-3 z-50 animate-slide-down"
                >
                  <p className="px-4 pb-2 text-xs font-bold text-surface-400 uppercase tracking-wider">
                    Shop by Category
                  </p>
                  <div className="grid grid-cols-1">
                    {CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        onClick={() => setCatMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700 hover:bg-brand-50 hover:text-brand-700 transition-colors group"
                      >
                        <span className="text-xl w-7 text-center">
                          {cat.icon}
                        </span>
                        <span className="font-medium">{cat.name}</span>
                        <ChevronDown className="w-3 h-3 ml-auto -rotate-90 opacity-0 group-hover:opacity-100 text-brand-500 transition-all" />
                      </Link>
                    ))}
                  </div>
                  <div className="border-t border-surface-100 mt-2 pt-2 px-4">
                    <Link
                      href="/products"
                      onClick={() => setCatMenuOpen(false)}
                      className="text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1.5"
                    >
                      View all products{" "}
                      <ChevronDown className="w-3.5 h-3.5 -rotate-90" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Search bar */}
            <div ref={searchRef} className="flex-1 max-w-2xl relative">
              <form onSubmit={handleSearch}>
                <div
                  className={`relative flex items-center rounded-2xl border-2 transition-all duration-200 ${searchFocused ? "border-brand-400 bg-white shadow-glow-sm" : "border-surface-200 bg-surface-50 hover:border-surface-300"}`}
                >
                  <Search
                    className={`absolute left-4 w-4 h-4 transition-colors ${searchFocused ? "text-brand-500" : "text-surface-400"}`}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    placeholder="Search products, brands, categories..."
                    className="w-full pl-11 pr-4 py-2.5 bg-transparent text-sm text-surface-900 placeholder:text-surface-400 focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute right-3 p-1 text-surface-400 hover:text-surface-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>
              {/* Search suggestions */}
              {searchFocused && !query && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-surface-0 rounded-2xl shadow-float border border-surface-200/60 p-4 z-50 animate-slide-down">
                  <p className="text-xs font-bold text-surface-400 uppercase tracking-wider mb-3">
                    Popular Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setQuery(s);
                          router.push(`/products?search=${s}`);
                          setSearchFocused(false);
                        }}
                        className="text-sm bg-surface-100 hover:bg-brand-100 text-surface-700 hover:text-brand-700 px-3 py-1.5 rounded-full font-medium transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right icons */}
            <div className="flex items-center gap-1">
              {/* Wishlist */}
              <Link
                href="/wishlist"
                className="relative p-2.5 text-surface-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-all hidden sm:flex items-center"
              >
                <Heart
                  className={`w-5 h-5 ${wishCount > 0 ? "fill-red-500 text-red-500" : ""}`}
                />
                {wishCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold leading-none">
                    {wishCount > 9 ? "9+" : wishCount}
                  </span>
                )}
              </Link>

              {/* Cart */}
              <button
                onClick={openCart}
                className="relative p-2.5 text-surface-500 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-all flex items-center"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 bg-brand-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold animate-bounce-soft shadow-glow-sm">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </button>

              {/* User */}
              {mounted && user ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-surface-100 transition-all"
                  >
                    <UserAvatar />
                    <span className="text-sm font-semibold text-surface-700 hidden lg:block max-w-[90px] truncate">
                      {user.name.split(" ")[0]}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-surface-400 hidden lg:block transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-60 bg-surface-0 rounded-2xl shadow-float border border-surface-200/60 py-2 z-50 animate-scale-in">
                      {/* User info */}
                      <div className="px-4 py-3 border-b border-surface-100">
                        <div className="flex items-center gap-3">
                          <UserAvatar />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-surface-900 truncate">
                              {user.name}
                            </p>
                            <p className="text-xs text-surface-400 truncate">
                              {user.email}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2">
                          <span className="badge badge-brand">
                            {user.role.replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Menu items */}
                      <div className="py-1">
                        {[
                          { href: "/profile", icon: User, label: "My Profile" },
                          {
                            href: "/orders",
                            icon: Package,
                            label: "My Orders",
                          },
                          { href: "/wallet", icon: Wallet, label: "My Wallet" },
                          { href: "/wishlist", icon: Heart, label: "Wishlist" },
                        ].map(({ href, icon: Icon, label }) => (
                          <Link
                            key={href}
                            href={href}
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700 hover:bg-surface-50 hover:text-surface-900 transition-colors"
                          >
                            <Icon className="w-4 h-4 text-surface-400" />
                            {label}
                          </Link>
                        ))}
                        {user.role === "SELLER" && (
                          <>
                            <div className="mx-4 my-1 border-t border-surface-100" />
                            <Link
                              href="/seller/dashboard"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                            >
                              <Store className="w-4 h-4 text-surface-400" />{" "}
                              Seller Dashboard
                            </Link>
                            <Link
                              href="/seller/orders"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-surface-700 hover:bg-surface-50 transition-colors"
                            >
                              <ShoppingBag className="w-4 h-4 text-surface-400" />{" "}
                              My Store Orders
                            </Link>
                          </>
                        )}
                        {(user.role === "ADMIN" ||
                          user.role === "SUPER_ADMIN") && (
                          <>
                            <div className="mx-4 my-1 border-t border-surface-100" />
                            <Link
                              href="/admin/dashboard"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-2.5 text-sm text-brand-700 hover:bg-brand-50 font-semibold transition-colors"
                            >
                              <LayoutDashboard className="w-4 h-4" /> Admin
                              Panel
                            </Link>
                          </>
                        )}
                      </div>

                      <div className="border-t border-surface-100 py-1">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className="btn-ghost text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link href="/auth/register" className="btn-primary btn-sm">
                    Get Started
                  </Link>
                </div>
              )}

              {/* Mobile menu toggle */}
              <button
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden btn-icon btn-ghost ml-1"
              >
                {mobileOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-surface-0 border-t border-surface-200/60 pb-4 animate-slide-down">
            <div className="px-4 py-3">
              <form onSubmit={handleSearch} className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  className="input pl-10"
                />
              </form>
            </div>
            <div className="px-2">
              <p className="px-3 py-1.5 text-xs font-bold text-surface-400 uppercase tracking-wider">
                Categories
              </p>
              <div className="grid grid-cols-2 gap-1">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-brand-50 text-sm text-surface-700 hover:text-brand-700 font-medium transition-colors"
                  >
                    <span className="text-lg">{cat.icon}</span> {cat.name}
                  </Link>
                ))}
              </div>
              {!user && (
                <div className="flex gap-2 mt-4 px-1">
                  <Link
                    href="/auth/login"
                    className="flex-1 btn-secondary text-center text-sm"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/register"
                    className="flex-1 btn-primary text-center text-sm"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
