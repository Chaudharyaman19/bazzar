'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Loader2, CheckCircle, XCircle, RefreshCw, Star } from 'lucide-react';
import { adminApi, api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const STATUS_STYLES: Record<string,string> = {
  APPROVED:'bg-green-100 text-green-700', PENDING:'bg-yellow-100 text-yellow-700',
  SUSPENDED:'bg-red-100 text-red-700', REJECTED:'bg-gray-100 text-gray-600',
};

export default function AdminStoresPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState<string|null>(null);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (status) params.status = status;
      const res = await api.get('/stores', { params: { ...params, status: status || undefined } });
      setStores(res.data.data?.stores || []);
      setTotal(res.data.meta?.total || 0);
      setTotalPages(res.data.meta?.totalPages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  const updateStoreStatus = async (storeId: string, newStatus: string) => {
    setUpdating(storeId);
    try {
      if (newStatus === 'APPROVED') {
        await adminApi.approveStore(storeId);
      } else if (newStatus === 'SUSPENDED') {
        await adminApi.suspendStore(storeId, 'Admin action');
      } else {
        await api.put(`/stores/${storeId}/status`, { status: newStatus });
      }
      setStores(prev => prev.map(s => s._id === storeId ? { ...s, status: newStatus } : s));
      toast.success(`Store ${newStatus.toLowerCase()}`);
    } catch (err: any) { toast.error(err.response?.data?.message || 'Update failed'); }
    setUpdating(null);
  };

  const ACTIONS: Record<string, { label: string; nextStatus: string; color: string }[]> = {
    PENDING:   [{ label: 'Approve', nextStatus: 'APPROVED', color: 'border-green-300 text-green-700 hover:bg-green-50' }, { label: 'Reject', nextStatus: 'REJECTED', color: 'border-red-300 text-red-600 hover:bg-red-50' }],
    APPROVED:  [{ label: 'Suspend', nextStatus: 'SUSPENDED', color: 'border-red-300 text-red-600 hover:bg-red-50' }],
    SUSPENDED: [{ label: 'Reactivate', nextStatus: 'APPROVED', color: 'border-green-300 text-green-700 hover:bg-green-50' }],
    REJECTED:  [{ label: 'Approve', nextStatus: 'APPROVED', color: 'border-green-300 text-green-700 hover:bg-green-50' }],
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">Manage Stores</h1><p className="text-sm text-gray-500 mt-1">{total} stores</p></div>
        <button onClick={load} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg font-medium"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search stores..." className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
        </div>
        <select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}} className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none bg-white">
          <option value="">All Status</option>
          <option value="PENDING">Pending</option><option value="APPROVED">Approved</option>
          <option value="SUSPENDED">Suspended</option><option value="REJECTED">Rejected</option>
        </select>
      </div>

      {loading ? <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Store','Owner','Rating','Sales','Commission','Status','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stores.map(s => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 font-bold text-sm flex-shrink-0 overflow-hidden">
                          {s.logo ? <img src={s.logo} alt="" className="w-full h-full object-cover" /> : s.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{s.name}</p>
                          <p className="text-xs text-gray-400">/{s.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-700 text-sm">{s.owner?.name||'—'}</p>
                      <p className="text-xs text-gray-400">{s.owner?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-sm font-semibold">{s.rating?.toFixed(1)||'0.0'}</span>
                        <span className="text-xs text-gray-400">({s.totalReviews||0})</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-medium">{s.totalSales||0}</td>
                    <td className="px-4 py-3 text-gray-600">{s.commissionRate||10}%</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[s.status]||'bg-gray-100 text-gray-600'}`}>{s.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {(ACTIONS[s.status]||[]).map(action => (
                          <button key={action.nextStatus} onClick={()=>updateStoreStatus(s._id,action.nextStatus)} disabled={updating===s._id}
                            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-50 ${action.color}`}>
                            {updating===s._id?'…':action.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {stores.length===0 && <div className="text-center py-12 text-gray-500 text-sm">No stores found</div>}
          </div>
          {totalPages>1 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {page}/{totalPages} · {total} stores</p>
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
