'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Loader2, Edit2, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const EMPTY = { code:'', description:'', discountType:'PERCENTAGE', discountValue:'', minOrderValue:'0', maxDiscount:'', startDate:'', endDate:'', usageLimit:'', perUserLimit:'1', firstTimeOnly:false, isActive:true };

export default function AdminCouponsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCoupons({ limit: 100 });
      setCoupons(res.data.data?.coupons || []);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm({ ...EMPTY }); setShowForm(true); };
  const openEdit = (coupon: any) => {
    setEditing(coupon);
    setForm({
      code: coupon.code, description: coupon.description,
      discountType: coupon.discountType, discountValue: String(coupon.discountValue),
      minOrderValue: String(coupon.minOrderValue||0), maxDiscount: String(coupon.maxDiscount||''),
      startDate: coupon.startDate?.slice(0,10)||'', endDate: coupon.endDate?.slice(0,10)||'',
      usageLimit: String(coupon.usageLimit||''), perUserLimit: String(coupon.perUserLimit||1),
      firstTimeOnly: coupon.firstTimeOnly||false, isActive: coupon.isActive,
    });
    setShowForm(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code||!form.discountValue||!form.startDate||!form.endDate) { toast.error('Fill all required fields'); return; }
    setSaving(true);
    const payload = {
      ...form,
      discountValue: Number(form.discountValue),
      minOrderValue: Number(form.minOrderValue||0),
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
      perUserLimit: Number(form.perUserLimit||1),
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
    };
    try {
      if (editing) {
        const res = await adminApi.updateCoupon(editing._id, payload);
        setCoupons(prev => prev.map(c => c._id === editing._id ? res.data.data : c));
        toast.success('Coupon updated');
      } else {
        const res = await adminApi.createCoupon(payload);
        setCoupons(prev => [res.data.data, ...prev]);
        toast.success('Coupon created');
      }
      setShowForm(false);
    } catch (err: any) { toast.error(err.response?.data?.message || 'Failed to save'); }
    setSaving(false);
  };

  const toggleCoupon = async (id: string, isActive: boolean) => {
    try {
      await adminApi.updateCoupon(id, { isActive: !isActive });
      setCoupons(prev => prev.map(c => c._id === id ? { ...c, isActive: !isActive } : c));
      toast.success(isActive ? 'Coupon disabled' : 'Coupon enabled');
    } catch { toast.error('Update failed'); }
  };

  const deleteCoupon = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      await adminApi.deleteCoupon(id);
      setCoupons(prev => prev.filter(c => c._id !== id));
      toast.success('Coupon deleted');
    } catch { toast.error('Delete failed'); }
  };

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) =>
    setForm((f: any) => ({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-gray-900">Coupons</h1><p className="text-sm text-gray-500 mt-1">{coupons.length} coupons</p></div>
        <button onClick={openCreate} className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors">
          <Plus className="w-4 h-4" /> New Coupon
        </button>
      </div>

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">{editing ? 'Edit Coupon' : 'Create Coupon'}</h2>
              <button onClick={()=>setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-full"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={save} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code *</label>
                  <input value={form.code} onChange={set('code')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono" placeholder="SAVE20" required />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <input value={form.description} onChange={set('description')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="20% off on all orders" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Type</label>
                  <select value={form.discountType} onChange={set('discountType')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none bg-white">
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                    <option value="FREE_SHIPPING">Free Shipping</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Discount Value *</label>
                  <input type="number" value={form.discountValue} onChange={set('discountValue')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="20" min="0" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Order Value (₹)</label>
                  <input type="number" value={form.minOrderValue} onChange={set('minOrderValue')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="0" min="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Max Discount (₹)</label>
                  <input type="number" value={form.maxDiscount} onChange={set('maxDiscount')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Unlimited" min="0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                  <input type="date" value={form.startDate} onChange={set('startDate')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                  <input type="date" value={form.endDate} onChange={set('endDate')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
                  <input type="number" value={form.usageLimit} onChange={set('usageLimit')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Unlimited" min="1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Per User Limit</label>
                  <input type="number" value={form.perUserLimit} onChange={set('perUserLimit')} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" min="1" />
                </div>
                <div className="col-span-2 flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.firstTimeOnly} onChange={set('firstTimeOnly')} className="accent-orange-500" />
                    <span className="text-sm font-medium text-gray-700">First-time users only</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={form.isActive} onChange={set('isActive')} className="accent-orange-500" />
                    <span className="text-sm font-medium text-gray-700">Active</span>
                  </label>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowForm(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60">
                  {saving ? 'Saving…' : editing ? 'Update Coupon' : 'Create Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {coupons.map(c => {
            const expired = new Date(c.endDate) < new Date();
            return (
              <div key={c._id} className={`bg-white rounded-xl border-2 p-5 ${!c.isActive||expired?'border-gray-200 opacity-70':'border-orange-200'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-mono font-bold text-lg text-orange-600 tracking-wider">{c.code}</p>
                    <p className="text-sm text-gray-600 mt-0.5">{c.description}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={()=>openEdit(c)} className="p-1.5 text-gray-400 hover:text-orange-500"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={()=>toggleCoupon(c._id,c.isActive)} className="p-1.5 text-gray-400 hover:text-orange-500">
                      {c.isActive ? <ToggleRight className="w-4 h-4 text-green-500" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={()=>deleteCoupon(c._id)} className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-gray-600">
                  <div className="flex justify-between">
                    <span>Discount</span>
                    <span className="font-semibold text-orange-600">
                      {c.discountType==='PERCENTAGE'?`${c.discountValue}%`:c.discountType==='FIXED'?`₹${c.discountValue}`:'Free Shipping'}
                    </span>
                  </div>
                  <div className="flex justify-between"><span>Min Order</span><span className="font-medium">₹{c.minOrderValue||0}</span></div>
                  {c.maxDiscount && <div className="flex justify-between"><span>Max Discount</span><span className="font-medium">₹{c.maxDiscount}</span></div>}
                  <div className="flex justify-between"><span>Usage</span><span className="font-medium">{c.usedCount||0}{c.usageLimit?`/${c.usageLimit}`:' (unlimited)'}</span></div>
                  <div className="flex justify-between"><span>Valid till</span><span className={`font-medium ${expired?'text-red-500':''}`}>{new Date(c.endDate).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span></div>
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${c.isActive&&!expired?'bg-green-100 text-green-700':expired?'bg-red-100 text-red-600':'bg-gray-100 text-gray-500'}`}>
                    {expired?'Expired':c.isActive?'Active':'Inactive'}
                  </span>
                  {c.firstTimeOnly && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">First-time only</span>}
                </div>
              </div>
            );
          })}
          {coupons.length===0 && <div className="col-span-3 text-center py-12 text-gray-500">No coupons yet. Create your first one!</div>}
        </div>
      )}
    </div>
  );
}
