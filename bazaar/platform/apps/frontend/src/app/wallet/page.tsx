'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet, ArrowUpRight, ArrowDownLeft, Plus, Minus, Loader2, TrendingUp } from 'lucide-react';
import { walletApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function WalletPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [addAmount, setAddAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'add' | 'withdraw'>('add');

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login?redirect=/wallet'); return; }
    walletApi.get().then(res => setWallet(res.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  if (!mounted) return null;
  if (!user) return null;

  const handleAddMoney = async () => {
    const amount = Number(addAmount);
    if (!amount || amount < 1) { toast.error('Enter a valid amount'); return; }
    setAddLoading(true);
    try {
      const res = await walletApi.addMoney(amount, paymentMethod);
      setWallet(res.data.data);
      setAddAmount('');
      toast.success(`₹${amount} added to wallet!`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to add money');
    }
    setAddLoading(false);
  };

  const handleWithdraw = async () => {
    const amount = Number(withdrawAmount);
    if (!amount || amount < 500) { toast.error('Minimum withdrawal is ₹500'); return; }
    if (amount > (wallet?.balance || 0)) { toast.error('Insufficient balance'); return; }
    setWithdrawLoading(true);
    try {
      const res = await walletApi.withdraw(amount);
      setWallet(res.data.data);
      setWithdrawAmount('');
      toast.success('Withdrawal initiated!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to withdraw');
    }
    setWithdrawLoading(false);
  };

  const transactions = [...(wallet?.transactions || [])].sort((a: any, b: any) =>
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Wallet className="w-6 h-6 text-orange-500" /> My Wallet
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Balance card */}
        <div className="md:col-span-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
          <p className="text-orange-100 text-sm mb-1">Available Balance</p>
          <h2 className="text-4xl font-extrabold mb-4">
            {loading ? '—' : `₹${wallet?.balance?.toLocaleString() || '0'}`}
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Earned', value: wallet?.totalEarned, icon: ArrowDownLeft },
              { label: 'Withdrawn', value: wallet?.totalWithdrawn, icon: ArrowUpRight },
              { label: 'Loyalty Pts', value: wallet?.loyaltyPoints, icon: TrendingUp },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="bg-white/10 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Icon className="w-3.5 h-3.5" />
                  <p className="text-xs text-orange-100">{label}</p>
                </div>
                <p className="text-sm font-bold">{loading ? '—' : (label === 'Loyalty Pts' ? (value || 0).toLocaleString() : `₹${(value || 0).toLocaleString()}`)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick stats */}
        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-4">Quick Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Total Transactions</span><span className="font-bold">{transactions.length}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Credits</span><span className="font-bold text-green-600">{transactions.filter((t: any) => t.type === 'CREDIT').length}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Debits</span><span className="font-bold text-red-600">{transactions.filter((t: any) => t.type === 'DEBIT').length}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Pending</span><span className="font-bold text-yellow-600">₹{wallet?.pendingWithdrawal?.toLocaleString() || 0}</span></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Add/Withdraw tabs */}
        <div className="card p-6">
          <div className="flex bg-gray-100 rounded-xl p-1 mb-5">
            <button onClick={() => setActiveTab('add')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === 'add' ? 'bg-white shadow text-orange-600' : 'text-gray-600'}`}>
              Add Money
            </button>
            <button onClick={() => setActiveTab('withdraw')} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${activeTab === 'withdraw' ? 'bg-white shadow text-orange-600' : 'text-gray-600'}`}>
              Withdraw
            </button>
          </div>

          {activeTab === 'add' ? (
            <div className="space-y-4">
              <div>
                <label className="label">Amount (₹)</label>
                <input
                  type="number"
                  value={addAmount}
                  onChange={e => setAddAmount(e.target.value)}
                  className="input"
                  placeholder="Enter amount"
                  min="1"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {QUICK_AMOUNTS.map(a => (
                    <button key={a} onClick={() => setAddAmount(String(a))} className="text-xs bg-orange-50 text-orange-600 px-3 py-1 rounded-lg hover:bg-orange-100 border border-orange-200 font-medium">
                      ₹{a}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Payment Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="input">
                  {['UPI', 'Credit Card', 'Debit Card', 'Net Banking'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <button onClick={handleAddMoney} disabled={addLoading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                {addLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Money
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="label">Amount (₹)</label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={e => setWithdrawAmount(e.target.value)}
                  className="input"
                  placeholder="Min ₹500"
                  min="500"
                />
                <p className="text-xs text-gray-500 mt-1">Available: ₹{wallet?.balance?.toLocaleString() || 0}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-700">
                💡 Withdrawals are processed within 2-3 business days to your registered bank account.
              </div>
              <button onClick={handleWithdraw} disabled={withdrawLoading || !wallet?.bankDetails?.accountNumber} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                {withdrawLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Minus className="w-4 h-4" />}
                Withdraw
              </button>
              {!wallet?.bankDetails?.accountNumber && (
                <p className="text-xs text-center text-red-500">Add bank account in profile to withdraw</p>
              )}
            </div>
          )}
        </div>

        {/* Loyalty points */}
        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-500" /> Loyalty Points
          </h3>
          <div className="bg-purple-50 rounded-xl p-5 text-center mb-4">
            <p className="text-3xl font-extrabold text-purple-600">{wallet?.loyaltyPoints?.toLocaleString() || 0}</p>
            <p className="text-sm text-purple-500 mt-1">Points</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600"><span>Cash Value</span><span className="font-bold">₹{((wallet?.loyaltyPoints || 0) * 0.5).toFixed(2)}</span></div>
            <p className="text-xs text-gray-400 mt-2">1 point = ₹0.50. Earn 1 point per ₹100 spent.</p>
          </div>
        </div>
      </div>

      {/* Transaction history */}
      <div className="card">
        <div className="p-5 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Transaction History</h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-orange-500 animate-spin" /></div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-10 text-gray-500 text-sm">No transactions yet</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {transactions.slice(0, 20).map((txn: any, i: number) => (
              <div key={i} className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${txn.type === 'CREDIT' ? 'bg-green-100' : 'bg-red-100'}`}>
                    {txn.type === 'CREDIT'
                      ? <ArrowDownLeft className="w-4 h-4 text-green-600" />
                      : <ArrowUpRight className="w-4 h-4 text-red-600" />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{txn.description}</p>
                    <p className="text-xs text-gray-400">{new Date(txn.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${txn.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                    {txn.type === 'CREDIT' ? '+' : '-'}₹{txn.amount?.toLocaleString()}
                  </p>
                  <span className={`text-xs ${txn.status === 'COMPLETED' ? 'text-green-500' : txn.status === 'PENDING' ? 'text-yellow-500' : 'text-red-500'}`}>
                    {txn.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
