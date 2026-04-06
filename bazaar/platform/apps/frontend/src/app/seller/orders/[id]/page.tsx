'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2, CheckCircle, Clock } from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const STATUS_STYLES: Record<string,string> = {
  PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
  PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
  DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800',
};
const NEXT_STATUS: Record<string,string[]> = {
  CONFIRMED:['PROCESSING'], PROCESSING:['SHIPPED'], SHIPPED:['DELIVERED'],
  PENDING:[], DELIVERED:[], CANCELLED:[],
};

export default function SellerOrderDetailPage() {
  const { id } = useParams<{id:string}>();
  const router = useRouter();
  const { user } = useAuthStore();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'SELLER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
  }, [user, router]);

  useEffect(() => {
    orderApi.getById(id).then(res => setOrder(res.data.data)).catch(()=>toast.error('Order not found')).finally(()=>setLoading(false));
  }, [id]);

  const updateStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const res = await orderApi.updateStatus(id, newStatus);
      setOrder(res.data.data);
      toast.success(`Order → ${newStatus}`);
    } catch (err:any) { toast.error(err.response?.data?.message||'Failed'); }
    setUpdating(false);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div>;
  if (!order) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/seller/orders" className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5 text-gray-600" /></Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Order #{order.orderNumber}</h1>
          <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
        </div>
        <span className={`ml-auto text-sm font-bold px-3 py-1.5 rounded-full ${STATUS_STYLES[order.status]||'bg-gray-100 text-gray-700'}`}>{order.status}</span>
      </div>

      {/* Status actions */}
      {NEXT_STATUS[order.status]?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <h2 className="font-bold text-gray-900 mb-3">Update Order Status</h2>
          <div className="flex gap-3">
            {NEXT_STATUS[order.status].map(next => (
              <button key={next} onClick={()=>updateStatus(next)} disabled={updating}
                className="bg-blue-500 hover:bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors disabled:opacity-60 flex items-center gap-2">
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Mark as {next}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Items */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-bold text-gray-900 mb-4">Items ({order.items?.length})</h2>
          <div className="space-y-3">
            {order.items?.map((item:any, i:number) => (
              <div key={i} className="flex gap-3">
                <div className="w-12 h-12 rounded-lg bg-gray-50 overflow-hidden flex-shrink-0">
                  {item.product?.images?.[0] && <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-900 truncate">{item.name||item.product?.name}</p>
                  <p className="text-xs text-gray-500">×{item.quantity} · ₹{item.price?.toLocaleString()}</p>
                  <p className="text-xs font-bold text-gray-900">Total: ₹{((item.price||0)*item.quantity).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Customer & Delivery */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-3">Customer</h2>
            <p className="text-sm font-semibold text-gray-900">{order.user?.name}</p>
            <p className="text-sm text-gray-500">{order.user?.email}</p>
            <p className="text-sm text-gray-500">{order.user?.phone}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-3">Delivery Address</h2>
            {order.shippingAddress && (
              <div className="text-sm text-gray-600 space-y-0.5">
                <p>{order.shippingAddress.street}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
                <p>📞 {order.shippingAddress.phone}</p>
              </div>
            )}
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-3">Payment</h2>
            <div className="text-sm space-y-1.5">
              <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="font-medium">{order.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Status</span><span className={`font-bold ${order.paymentStatus==='PAID'?'text-green-600':'text-yellow-600'}`}>{order.paymentStatus}</span></div>
              <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-100"><span>Total</span><span className="text-orange-600">₹{order.total?.toLocaleString()}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
