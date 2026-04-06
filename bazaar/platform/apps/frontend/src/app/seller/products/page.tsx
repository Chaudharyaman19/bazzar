'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Package, Plus, Search, Edit2, Trash2, Loader2, Eye } from 'lucide-react';
import { productApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function SellerProductsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'SELLER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') { router.push('/'); return; }
  }, [user]);

  useEffect(() => {
    if (!mounted) return;
    setLoading(true);
    const params: any = { page, limit: 20 };
    if (search) params.search = search;
    if (status) params.status = status;
    productApi.getSellerProducts(params).then(res => {
      setProducts(res.data.data?.products || []);
      setTotal(res.data.meta?.total || 0);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [page, search, status, mounted]);

  if (!mounted) return null;

  const deleteProduct = async (id: string) => {
    if (!confirm('Delete this product?')) return;
    try {
      await productApi.delete(id);
      setProducts(prev => prev.filter(p => p._id !== id));
      toast.success('Product deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'badge-green', DRAFT: 'badge-yellow', INACTIVE: 'badge-red', OUT_OF_STOCK: 'badge-red'
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><Package className="w-6 h-6 text-orange-500" /> My Products</h1>
          <p className="text-sm text-gray-500 mt-1">{total} total products</p>
        </div>
        <Link href="/seller/products/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add Product
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search products..." className="input pl-9" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="input w-40">
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="INACTIVE">Inactive</option>
          <option value="OUT_OF_STOCK">Out of Stock</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Product', 'SKU', 'Price', 'Stock', 'Sales', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map(p => (
                  <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                          {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="max-w-[220px]">
                          <p className="font-semibold text-gray-900 truncate">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.category?.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{p.sku || '—'}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold">₹{p.price?.toLocaleString()}</p>
                      {p.comparePrice && <p className="text-xs text-gray-400 line-through">₹{p.comparePrice?.toLocaleString()}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${p.stock === 0 ? 'text-red-500' : p.stock < 10 ? 'text-yellow-600' : 'text-green-600'}`}>{p.stock}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{p.soldCount || 0}</td>
                    <td className="px-4 py-3">
                      <span className={`badge text-xs ${STATUS_COLORS[p.status] || 'badge-blue'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Link href={`/product/${p.slug}`} className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors" title="View"><Eye className="w-4 h-4" /></Link>
                        <Link href={`/seller/products/${p._id}/edit`} className="p-1.5 text-gray-400 hover:text-orange-500 transition-colors" title="Edit"><Edit2 className="w-4 h-4" /></Link>
                        <button onClick={() => deleteProduct(p._id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {products.length === 0 && (
              <div className="text-center py-12">
                <Package className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No products yet.</p>
                <Link href="/seller/products/new" className="text-orange-500 hover:underline text-sm">Add your first product →</Link>
              </div>
            )}
          </div>
          {total > 20 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">Showing {(page-1)*20+1}–{Math.min(page*20,total)} of {total}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50">Prev</button>
                <button onClick={() => setPage(p=>p+1)} disabled={page*20>=total} className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
