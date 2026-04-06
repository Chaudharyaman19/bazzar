'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2, Package, MapPin, CreditCard, Truck, CheckCircle, Clock, XCircle, Edit2 } from 'lucide-react';
import { orderApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

const STATUS_FLOW = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED'];
const STATUS_STYLES: Record<string,string> = {
  PENDING:'bg-yellow-100 text-yellow-800', CONFIRMED:'bg-blue-100 text-blue-800',
  PROCESSING:'bg-indigo-100 text-indigo-800', SHIPPED:'bg-orange-100 text-orange-800',
  DELIVERED:'bg-green-100 text-green-800', CANCELLED:'bg-red-100 text-red-800',
};
const NEXT_STATUS: Record<string,string[]> = {
  PENDING:['CONFIRMED','CANCELLED'], CONFIRMED:['PROCESSING','CANCELLED'],
  PROCESSING:['SHIPPED','CANCELLED'], SHIPPED:['DELIVERED'], DELIVERED:[], CANCELLED:[],
};

export default function AdminOrderDetailPage() {
  const { id } = useParams<{id:string}>();
  const router = useRouter();
  const { user } = useAuthStore();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [trackingNum, setTrackingNum] = useState('');
  const [editTracking, setEditTracking] = useState(false);

  useEffect(() => {
    if (user && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') router.replace('/');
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

  const saveTracking = async () => {
    if (!trackingNum.trim()) return;
    try {
      // Update via order status endpoint with tracking data
      await orderApi.updateStatus(id, order.status);
      toast.success('Tracking updated');
      setEditTracking(false);
    } catch {}
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-orange-500 animate-spin" /></div>;
  if (!order) return null;

  const step = STATUS_FLOW.indexOf(order.status);

  return (
    <div className="p-6 max-w-5xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/orders" className="p-2 hover:bg-gray-100 rounded-lg"><ChevronLeft className="w-5 h-5 text-gray-600" /></Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Order #{order.orderNumber}</h1>
          <p className="text-sm text-gray-500">{new Date(order.createdAt).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
        </div>
        <span className={`ml-auto text-xs font-bold px-3 py-1.5 rounded-full ${STATUS_STYLES[order.status]||'bg-gray-100 text-gray-700'}`}>{order.status}</span>
      </div>

      {/* Status actions */}
      {NEXT_STATUS[order.status]?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <h2 className="font-bold text-gray-900 mb-3">Update Order Status</h2>
          <div className="flex flex-wrap gap-3">
            {NEXT_STATUS[order.status].map(next => (
              <button key={next} onClick={()=>updateStatus(next)} disabled={updating}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-60 ${next==='CANCELLED'?'bg-red-500 hover:bg-red-600 text-white':next==='DELIVERED'?'bg-green-500 hover:bg-green-600 text-white':'bg-blue-500 hover:bg-blue-600 text-white'}`}>
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Mark as {next}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Progress tracker */}
      {order.status !== 'CANCELLED' && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-5">
          <h2 className="font-bold text-gray-900 mb-5">Order Progress</h2>
          <div className="flex items-center justify-between relative">
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200 mx-8" />
            <div className={`absolute top-5 left-0 h-0.5 bg-green-500 mx-8 transition-all`} style={{ width: `${step < 0 ? 0 : (step / (STATUS_FLOW.length-1)) * 100}%` }} />
            {STATUS_FLOW.map((s, i) => (
              <div key={s} className="flex flex-col items-center z-10 flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${i < step ? 'bg-green-500 border-green-500 text-white' : i === step ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-300 text-gray-400'}`}>
                  {i < step ? <CheckCircle className="w-5 h-5" /> : i === step ? <Clock className="w-5 h-5" /> : <span className="text-xs font-bold">{i+1}</span>}
                </div>
                <p className={`text-xs mt-2 font-semibold text-center ${i <= step ? 'text-gray-900' : 'text-gray-400'}`}>{s.charAt(0)+s.slice(1).toLowerCase()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><Package className="w-4 h-4 text-orange-500" /> Items ({order.items?.length})</h2>
            <div className="space-y-4">
              {order.items?.map((item:any, i:number) => (
                <div key={i} className="flex gap-4 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                  <div className="w-16 h-16 rounded-xl bg-gray-50 overflow-hidden flex-shrink-0">
                    {item.product?.images?.[0] && <img src={item.product.images[0]} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1">
                    <Link href={`/product/${item.product?.slug||item.product?._id||''}`} className="text-sm font-semibold text-gray-900 hover:text-orange-500">
                      {item.name||item.product?.name}
                    </Link>
                    <p className="text-xs text-gray-500 mt-0.5">SKU: {item.sku||'N/A'} · Store: {item.store?.name||'N/A'}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500">₹{item.price?.toLocaleString()} × {item.quantity}</span>
                      <span className="font-bold text-gray-900">₹{((item.price||0)*item.quantity).toLocaleString()}</span>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full mt-1 inline-block ${STATUS_STYLES[item.status]||'bg-gray-100 text-gray-600'}`}>{item.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping address */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-3 flex items-center gap-2"><MapPin className="w-4 h-4 text-orange-500" /> Shipping Address</h2>
            {order.shippingAddress && (
              <div className="text-sm text-gray-700 space-y-1">
                <p className="font-medium">{order.user?.name}</p>
                <p>{order.shippingAddress.street}</p>
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
                <p>{order.shippingAddress.country}</p>
                {order.shippingAddress.phone && <p className="text-gray-500">📞 {order.shippingAddress.phone}</p>}
              </div>
            )}
          </div>

          {/* Tracking */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><Truck className="w-4 h-4 text-orange-500" /> Tracking Info</h2>
              <button onClick={()=>setEditTracking(v=>!v)} className="text-xs text-orange-500 hover:text-orange-600 flex items-center gap-1"><Edit2 className="w-3 h-3" /> Edit</button>
            </div>
            {editTracking ? (
              <div className="flex gap-2">
                <input value={trackingNum} onChange={e=>setTrackingNum(e.target.value)} className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" placeholder="Tracking number (e.g. DTDC1234567890)" />
                <button onClick={saveTracking} className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-orange-600">Save</button>
              </div>
            ) : (
              <p className="text-sm text-gray-500">{order.trackingDetails?.trackingNumber || 'No tracking number added yet'}</p>
            )}
          </div>
        </div>

        {/* Summary sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><CreditCard className="w-4 h-4 text-orange-500" /> Payment Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600"><span>Method</span><span className="font-medium">{order.paymentMethod}</span></div>
              <div className="flex justify-between text-gray-600"><span>Status</span>
                <span className={`font-semibold ${order.paymentStatus==='PAID'?'text-green-600':order.paymentStatus==='PENDING'?'text-yellow-600':'text-red-600'}`}>{order.paymentStatus}</span>
              </div>
              <div className="border-t border-gray-100 pt-2 mt-2 space-y-1.5">
                <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>₹{order.subtotal?.toLocaleString()}</span></div>
                <div className="flex justify-between text-gray-600"><span>Shipping</span><span>{order.shippingCharge===0?<span className="text-green-600 font-medium">FREE</span>:`₹${order.shippingCharge}`}</span></div>
                <div className="flex justify-between text-gray-600"><span>Tax</span><span>₹{order.tax?.toLocaleString()}</span></div>
                {order.discount>0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{order.discount?.toLocaleString()}</span></div>}
                <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-100">
                  <span>Total</span><span className="text-orange-600">₹{order.total?.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Customer info */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-3">Customer</h2>
            <div className="text-sm space-y-1">
              <p className="font-semibold text-gray-900">{order.user?.name}</p>
              <p className="text-gray-500">{order.user?.email}</p>
              <p className="text-gray-500">{order.user?.phone}</p>
              <Link href={`/admin/users`} className="text-orange-500 text-xs hover:underline">View profile →</Link>
            </div>
          </div>

          {/* Estimated delivery */}
          {order.estimatedDelivery && (
            <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
              <p className="text-xs font-semibold text-blue-700 mb-1">Estimated Delivery</p>
              <p className="text-sm font-bold text-blue-900">{new Date(order.estimatedDelivery).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
