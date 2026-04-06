"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { categoryApi } from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sort, setSort] = useState("-createdAt");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [catRes, prodRes] = await Promise.all([
          categoryApi.getBySlug(slug),
          categoryApi.getProducts(slug, { page, limit: 20, sort }),
        ]);
        setCategory(catRes.data.data);
        setProducts(prodRes.data.data?.products || []);
        setTotalPages(prodRes.data.meta?.totalPages || 1);
      } catch {}
      setLoading(false);
    };
    load();
  }, [slug, page, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      {category && (
        <div
          className="relative rounded-2xl overflow-hidden mb-8 bg-gradient-to-r from-orange-500 to-orange-600"
          style={{ minHeight: 550 }}
        >
          {category.bannerImage && (
            <img
              src={category.bannerImage}
              alt={category.name}
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
          )}
          <div className="relative z-10 p-8 text-white">
            <nav className="flex items-center gap-2 text-xs text-orange-200 mb-3">
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <ChevronRight className="w-3 h-3" />
              <span>{category.name}</span>
            </nav>
            <h1 className="text-3xl font-extrabold mb-2">
              {category.icon} {category.name}
            </h1>
            {category.description && (
              <p className="text-orange-100 text-sm max-w-xl">
                {category.description}
              </p>
            )}
          </div>
        </div>
      )}

      {category?.subcategories?.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {category.subcategories.map((sub: any) => (
            <button
              key={sub.slug}
              className="text-sm bg-white border border-gray-200 hover:border-orange-400 hover:text-orange-600 px-4 py-2 rounded-full transition-colors font-medium"
            >
              {sub.name}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-gray-500">
          {products.length} products found
        </p>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
        >
          <option value="-createdAt">Newest First</option>
          <option value="popular">Most Popular</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="card">
              <div className="skeleton aspect-square" />
              <div className="p-3 space-y-2">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-5 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
          {products.length === 0 && (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">📦</p>
              <h3 className="text-lg font-bold text-gray-700">
                No products in this category yet
              </h3>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {[...Array(Math.min(5, totalPages))].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium ${page === i + 1 ? "bg-orange-500 text-white" : "bg-white border border-gray-200 text-gray-700 hover:border-orange-300"}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
