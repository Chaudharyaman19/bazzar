'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, ChevronRight, RefreshCw } from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const STATUS_STYLES: Record<string,string> = {
  PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
  PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
  DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800',
};
const NEXT_STATUS: Record<string,string[]> = {
  CONFIRMED:['PROCESSING'], PROCESSING:['SHIPPED'], SHIPPED:['DELIVERED'], PENDING:[], DELIVERED:[], CANCELLED:[],
};

export default function SellerOrdersPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState<string|null>(null);

  useEffect(() => {
    if (user && user.role !== 'SELLER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20, sort: '-createdAt' };
      if (status) params.status = status;
      const res = await orderApi.getSellerOrders(params);
      setOrders(res.data.data?.orders || []);
      setTotal(res.data.meta?.total || 0);
      setTotalPages(res.data.meta?.totalPages || 1);
    } catch {}
    setLoading(false);
  }, [page, status]);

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">My Store Orders</h1><p className="text-sm text-gray-500 mt-1">{total} total orders</p></div>
        <button onClick={load} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg font-medium transition-colors"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      <div className="flex gap-2 flex-wrap mb-5">
        {['','PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s => (
          <button key={s} onClick={()=>{setStatus(s);setPage(1);}} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${status===s?'bg-orange-500 text-white':'bg-white border border-gray-200 text-gray-600 hover:border-orange-300'}`}>{s||'All'}</button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="text-center py-16 text-gray-500"><p className="text-4xl mb-3">📦</p><p>No orders yet</p></div>
          ) : orders.map(o => (
            <div key={o._id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="font-mono text-sm font-bold text-orange-600">#{o.orderNumber}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{new Date(o.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${STATUS_STYLES[o.status]||'bg-gray-100 text-gray-700'}`}>{o.status}</span>
                  <Link href={`/seller/orders/${o._id}`} className="text-gray-400 hover:text-gray-700"><ChevronRight className="w-4 h-4" /></Link>
                </div>
              </div>

              <div className="flex items-center gap-3 mb-4 overflow-x-auto pb-1">
                {o.items?.slice(0,4).map((item: any, i: number) => (
                  <div key={i} className="flex-shrink-0 flex items-center gap-2 bg-gray-50 rounded-xl p-2">
                    <div className="w-10 h-10 rounded-lg bg-white overflow-hidden">
                      {item.product?.images?.[0] && <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900 max-w-[100px] truncate">{item.name||item.product?.name}</p>
                      <p className="text-xs text-gray-500">×{item.quantity} · ₹{item.price?.toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <span className="text-gray-500">Customer: </span>
                  <span className="font-semibold text-gray-900">{o.user?.name}</span>
                  <span className="text-gray-400 ml-2">· {o.user?.phone}</span>
                  <span className="ml-4 font-bold text-orange-600">₹{o.total?.toLocaleString()}</span>
                </div>
                <div className="flex gap-2">
                  {NEXT_STATUS[o.status]?.map(next => (
                    <button key={next} onClick={()=>updateStatus(o._id,next)} disabled={updating===o._id}
                      className="text-xs font-bold px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50">
                      {updating===o._id?'…':`Mark ${next}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-3 mt-8">
          <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1} className="border border-gray-200 bg-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-50">Prev</button>
          <span className="flex items-center text-sm text-gray-500">Page {page} / {totalPages}</span>
          <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages} className="border border-gray-200 bg-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-50">Next</button>
        </div>
      )}
    </div>
  );
}
