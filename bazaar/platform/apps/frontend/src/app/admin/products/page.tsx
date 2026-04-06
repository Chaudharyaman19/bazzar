'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Loader2, Edit2, Trash2, Eye, ToggleLeft, ToggleRight, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function AdminProductsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (status) params.status = status;
      const res = await api.get('/products', { params });
      setProducts(res.data.data?.products || []);
      setTotal(res.data.meta?.total || 0);
      setTotalPages(res.data.meta?.totalPages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.put(`/products/${id}`, { status: newStatus });
      setProducts(prev => prev.map(p => p._id === id ? { ...p, status: newStatus } : p));
      toast.success(`Product ${newStatus.toLowerCase()}`);
    } catch { toast.error('Update failed'); }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts(prev => prev.filter(p => p._id !== id));
      toast.success('Product deleted');
    } catch { toast.error('Delete failed'); }
  };

  const STATUS_COLORS: Record<string,string> = {
    ACTIVE:'bg-green-100 text-green-700', INACTIVE:'bg-gray-100 text-gray-600',
    DRAFT:'bg-yellow-100 text-yellow-700', OUT_OF_STOCK:'bg-red-100 text-red-700',
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">Manage Products</h1><p className="text-sm text-gray-500 mt-1">{total} products</p></div>
        <button onClick={load} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg font-medium"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search products..." className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
        </div>
        <select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white">
          <option value="">All Status</option>
          <option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
          <option value="DRAFT">Draft</option><option value="OUT_OF_STOCK">Out of Stock</option>
        </select>
      </div>

      {loading ? <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Product','Store','Price','Stock','Sales','Status','Featured','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {products.map(p => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0">
                          {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="max-w-[200px]">
                          <p className="font-semibold text-gray-900 text-sm truncate">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.brand||p.category?.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{p.store?.name||'—'}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">₹{p.price?.toLocaleString()}</p>
                      {p.comparePrice && <p className="text-xs text-gray-400 line-through">₹{p.comparePrice?.toLocaleString()}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold text-sm ${p.stock===0?'text-red-500':p.stock<10?'text-yellow-600':'text-green-600'}`}>{p.stock}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-sm">{p.soldCount||0}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status]||'bg-gray-100 text-gray-600'}`}>{p.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.isFeatured?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-500'}`}>
                        {p.isFeatured?'Yes':'No'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Link href={`/product/${p.slug}`} className="p-1.5 text-gray-400 hover:text-blue-500 transition-colors" title="View"><Eye className="w-4 h-4" /></Link>
                        <button onClick={()=>toggleStatus(p._id,p.status)} className="p-1.5 text-gray-400 hover:text-orange-500 transition-colors" title={p.status==='ACTIVE'?'Deactivate':'Activate'}>
                          {p.status==='ACTIVE'?<ToggleRight className="w-4 h-4 text-green-500" />:<ToggleLeft className="w-4 h-4" />}
                        </button>
                        <button onClick={()=>deleteProduct(p._id)} className="p-1.5 text-gray-400 hover:text-red-500 transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {products.length===0 && <div className="text-center py-12 text-gray-500 text-sm">No products found</div>}
          </div>
          {totalPages>1 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {page} of {totalPages} · {total} products</p>
              <div className="flex gap-2">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="text-sm border border-gray-200 bg-white px-3 py-1.5 rounded-lg disabled:opacity-50">Prev</button>
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="text-sm border border-gray-200 bg-white px-3 py-1.5 rounded-lg disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
