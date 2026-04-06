'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Loader2, ChevronRight, RefreshCw } from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const STATUS_STYLES: Record<string, string> = {
  PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
  PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
  DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800', REFUNDED:'bg-gray-100 text-gray-700',
};
const NEXT_STATUS: Record<string, string[]> = {
  PENDING:['CONFIRMED','CANCELLED'], CONFIRMED:['PROCESSING','CANCELLED'],
  PROCESSING:['SHIPPED','CANCELLED'], SHIPPED:['DELIVERED'], DELIVERED:[], CANCELLED:[], REFUNDED:[],
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState<string|null>(null);

  useEffect(() => { if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/'); }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20, sort: '-createdAt' };
      if (search) params.search = search;
      if (status) params.status = status;
      const res = await orderApi.getAll(params);
      setOrders(res.data.data?.orders || []);
      setTotal(res.data.meta?.total || 0);
      setTotalPages(res.data.meta?.totalPages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (orderId: string, newStatus: string) => {
    setUpdating(orderId);
    try {
      await orderApi.updateStatus(orderId, newStatus);
      toast.success(`Order → ${newStatus}`);
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: newStatus } : o));
    } catch (err: any) { toast.error(err.response?.data?.message || 'Update failed'); }
    setUpdating(null);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">Manage Orders</h1><p className="text-sm text-gray-500 mt-1">{total} total orders</p></div>
        <button onClick={load} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors font-medium"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>
      <div className="flex gap-2 flex-wrap mb-4">
        {['','PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${status===s?'bg-orange-500 text-white':'bg-white border border-gray-200 text-gray-600 hover:border-orange-300'}`}>{s||'All'}</button>
        ))}
      </div>
      <div className="relative max-w-sm mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search order number..." className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
      </div>
      {loading ? <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Order #','Customer','Items','Total','Payment','Status','Date','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map(o => (
                  <tr key={o._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3"><Link href={`/admin/orders/${o._id}`} className="font-mono text-xs font-bold text-orange-600 hover:underline">#{o.orderNumber}</Link></td>
                    <td className="px-4 py-3"><p className="font-medium text-gray-900">{o.user?.name||'N/A'}</p><p className="text-xs text-gray-400">{o.user?.email}</p></td>
                    <td className="px-4 py-3 text-gray-500">{o.items?.length}</td>
                    <td className="px-4 py-3 font-bold">₹{o.total?.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium">{o.paymentMethod}</p>
                      <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${o.paymentStatus==='PAID'?'bg-green-100 text-green-700':o.paymentStatus==='PENDING'?'bg-yellow-100 text-yellow-700':'bg-red-100 text-red-700'}`}>{o.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3"><span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[o.status]||'bg-gray-100 text-gray-700'}`}>{o.status}</span></td>
                    <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{new Date(o.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 flex-wrap">
                        {NEXT_STATUS[o.status]?.map(next => (
                          <button key={next} onClick={()=>updateStatus(o._id,next)} disabled={updating===o._id}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap disabled:opacity-50 ${next==='CANCELLED'?'border-red-300 text-red-600 hover:bg-red-50':next==='DELIVERED'?'border-green-300 text-green-700 hover:bg-green-50':'border-blue-300 text-blue-600 hover:bg-blue-50'}`}>
                            {updating===o._id?'…':`→ ${next}`}
                          </button>
                        ))}
                        <Link href={`/admin/orders/${o._id}`} className="p-1 text-gray-400 hover:text-gray-700"><ChevronRight className="w-4 h-4" /></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length===0 && <div className="text-center py-12 text-gray-500 text-sm">No orders found</div>}
          </div>
          {totalPages>1 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {page} of {totalPages} · {total} orders</p>
              <div className="flex gap-2">
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="text-sm border border-gray-200 bg-white px-3 py-1.5 rounded-lg disabled:opacity-50 hover:bg-gray-50">Prev</button>
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="text-sm border border-gray-200 bg-white px-3 py-1.5 rounded-lg disabled:opacity-50 hover:bg-gray-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
