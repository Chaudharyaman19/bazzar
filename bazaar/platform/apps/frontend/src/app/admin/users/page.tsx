'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Loader2, Shield, ShieldOff, Trash2, RefreshCw } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const ROLE_COLORS: Record<string,string> = {
  SUPER_ADMIN:'bg-red-100 text-red-700', ADMIN:'bg-purple-100 text-purple-700',
  SELLER:'bg-blue-100 text-blue-700', CUSTOMER:'bg-gray-100 text-gray-600',
};

export default function AdminUsersPage() {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [updating, setUpdating] = useState<string|null>(null);

  useEffect(() => {
    if (currentUser && currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPER_ADMIN') router.replace('/');
  }, [currentUser, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (role) params.role = role;
      const res = await adminApi.getUsers(params);
      setUsers(res.data.data?.users || []);
      setTotal(res.data.meta?.total || 0);
      setTotalPages(res.data.meta?.totalPages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, role]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (id: string, isActive: boolean) => {
    setUpdating(id);
    try {
      await adminApi.updateUser(id, { isActive: !isActive });
      setUsers(prev => prev.map(u => u._id === id ? { ...u, isActive: !isActive } : u));
      toast.success(isActive ? 'User deactivated' : 'User activated');
    } catch { toast.error('Update failed'); }
    setUpdating(null);
  };

  const deleteUser = async (id: string, name: string) => {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await adminApi.updateUser(id, { isActive: false }); // soft delete
      setUsers(prev => prev.filter(u => u._id !== id));
      toast.success('User removed');
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">Manage Users</h1><p className="text-sm text-gray-500 mt-1">{total} users</p></div>
        <button onClick={load} className="flex items-center gap-2 text-sm border border-gray-200 bg-white hover:bg-gray-50 px-3 py-2 rounded-lg font-medium"><RefreshCw className="w-4 h-4" /> Refresh</button>
      </div>

      {/* Role filter tabs */}
      <div className="flex gap-2 flex-wrap mb-4">
        {['','CUSTOMER','SELLER','ADMIN','SUPER_ADMIN'].map(r => (
          <button key={r} onClick={()=>{setRole(r);setPage(1);}} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${role===r?'bg-orange-500 text-white':'bg-white border border-gray-200 text-gray-600 hover:border-orange-300'}`}>{r||'All Roles'}</button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search name or email..." className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" />
      </div>

      {loading ? <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['User','Role','Phone','Verified','Status','Joined','Actions'].map(h=><th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map(u => (
                  <tr key={u._id} className={`hover:bg-gray-50 transition-colors ${!u.isActive?'opacity-60':''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-orange-400 to-orange-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                          {u.name?.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{u.name}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_COLORS[u.role]||'bg-gray-100 text-gray-600'}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{u.phone||'—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${u.isEmailVerified?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}`}>
                        {u.isEmailVerified?'✓ Yes':'✗ No'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${u.isActive?'bg-green-100 text-green-700':'bg-red-100 text-red-600'}`}>
                        {u.isActive?'Active':'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={()=>toggleStatus(u._id, u.isActive)}
                          disabled={updating===u._id || u._id===currentUser?._id}
                          className={`p-1.5 rounded-lg transition-colors disabled:opacity-40 ${u.isActive?'text-red-500 hover:bg-red-50':'text-green-500 hover:bg-green-50'}`}
                          title={u.isActive?'Deactivate':'Activate'}
                        >
                          {u.isActive ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length===0 && <div className="text-center py-12 text-gray-400 text-sm">No users found</div>}
          </div>
          {totalPages>1 && (
            <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {page}/{totalPages} · {total} users</p>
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
