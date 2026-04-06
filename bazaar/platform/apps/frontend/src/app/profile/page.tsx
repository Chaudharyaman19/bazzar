"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  MapPin,
  Plus,
  Loader2,
  Edit2,
  Trash2,
  Check,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { authApi, addressApi } from "@/lib/api";
import toast from "react-hot-toast";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export default function ProfilePage() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [profile, setProfile] = useState({ name: "", phone: "", avatar: "" });
  const [loading, setLoading] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: "HOME",
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    isDefault: false,
  });
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "profile" | "addresses" | "security"
  >("profile");
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  useEffect(() => {
    setMounted(true);
    if (!user) {
      router.push("/auth/login");
      return;
    }
    setProfile({
      name: user.name,
      phone: user.phone || "",
      avatar: user.avatar || "",
    });
    addressApi
      .getAll()
      .then((res) => setAddresses(res.data.data || []))
      .catch(() => {});
  }, [user]);

  if (!mounted || !user) return null;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.updateProfile(profile);
      setUser(res.data.data?.user);
      toast.success("Profile updated!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Update failed");
    }
    setLoading(false);
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (passwords.new.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await authApi.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.new,
      });
      setPasswords({ current: "", new: "", confirm: "" });
      toast.success("Password changed!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to change password");
    }
    setLoading(false);
  };

  const addAddress = async () => {
    if (
      !newAddress.street ||
      !newAddress.city ||
      !newAddress.state ||
      !newAddress.pincode
    ) {
      toast.error("Please fill all fields");
      return;
    }
    try {
      const res = await addressApi.add(newAddress);
      setAddresses(res.data.data || []);
      setShowAddAddress(false);
      setNewAddress({
        label: "HOME",
        street: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
        isDefault: false,
      });
      toast.success("Address added!");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to add address");
    }
  };

  const deleteAddress = async (id: string) => {
    try {
      const res = await addressApi.delete(id);
      setAddresses(res.data.data || []);
      toast.success("Address deleted");
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <User className="w-6 h-6 text-orange-500" /> My Account
      </h1>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        {(["profile", "addresses", "security"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`px-6 py-3 text-sm font-semibold capitalize transition-colors ${activeTab === t ? "border-b-2 border-orange-500 text-orange-600" : "text-gray-500 hover:text-gray-700"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1">
            <div className="card p-6 text-center">
              <div className="w-24 h-24 bg-orange-500 rounded-full flex items-center justify-center text-white text-3xl font-extrabold mx-auto mb-4">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <h3 className="font-bold text-gray-900">{user.name}</h3>
              <p className="text-sm text-gray-500">{user.email}</p>
              <span className="badge badge-orange mt-2">{user.role}</span>
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-2 text-sm text-left">
                <div className="flex justify-between">
                  <span className="text-gray-500">Email verified</span>
                  <span
                    className={`font-medium ${user.isEmailVerified ? "text-green-600" : "text-red-500"}`}
                  >
                    {user.isEmailVerified ? "✓ Yes" : "✗ No"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Account status</span>
                  <span
                    className={`font-medium ${user.isActive ? "text-green-600" : "text-red-500"}`}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="card p-6">
              <h2 className="font-bold text-gray-900 mb-5">Edit Profile</h2>
              <form onSubmit={saveProfile} className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    value={profile.name}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, name: e.target.value }))
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input
                    value={user.email}
                    className="input bg-gray-50"
                    disabled
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    Email cannot be changed
                  </p>
                </div>
                <div>
                  <label className="label">Phone Number</label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, phone: e.target.value }))
                    }
                    className="input"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex items-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Save Changes
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "addresses" && (
        <div>
          <div className="flex justify-between items-center mb-5">
            <p className="text-sm text-gray-500">
              {addresses.length} saved address
              {addresses.length !== 1 ? "es" : ""}
            </p>
            <button
              onClick={() => setShowAddAddress((v) => !v)}
              className="btn-primary py-2 text-sm flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Address
            </button>
          </div>

          {showAddAddress && (
            <div className="card p-6 mb-5 border-2 border-orange-200">
              <h3 className="font-bold text-gray-900 mb-4">Add New Address</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Label</label>
                  <select
                    value={newAddress.label}
                    onChange={(e) =>
                      setNewAddress((a) => ({ ...a, label: e.target.value }))
                    }
                    className="input"
                  >
                    <option>HOME</option>
                    <option>WORK</option>
                    <option>OTHER</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="label">Street Address</label>
                  <input
                    value={newAddress.street}
                    onChange={(e) =>
                      setNewAddress((a) => ({ ...a, street: e.target.value }))
                    }
                    className="input"
                    placeholder="House No., Street, Area"
                  />
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    value={newAddress.city}
                    onChange={(e) =>
                      setNewAddress((a) => ({ ...a, city: e.target.value }))
                    }
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">State</label>
                  <select
                    value={newAddress.state}
                    onChange={(e) =>
                      setNewAddress((a) => ({ ...a, state: e.target.value }))
                    }
                    className="input"
                  >
                    <option value="">Select State</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Pincode</label>
                  <input
                    value={newAddress.pincode}
                    onChange={(e) =>
                      setNewAddress((a) => ({ ...a, pincode: e.target.value }))
                    }
                    className="input"
                    maxLength={6}
                  />
                </div>
                <div className="flex items-center gap-2 mt-5">
                  <input
                    type="checkbox"
                    id="default"
                    checked={newAddress.isDefault}
                    onChange={(e) =>
                      setNewAddress((a) => ({
                        ...a,
                        isDefault: e.target.checked,
                      }))
                    }
                    className="accent-orange-500"
                  />
                  <label htmlFor="default" className="text-sm text-gray-700">
                    Set as default address
                  </label>
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={addAddress}
                  className="btn-primary py-2 text-sm"
                >
                  Save Address
                </button>
                <button
                  onClick={() => setShowAddAddress(false)}
                  className="btn-secondary py-2 text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className={`card p-5 ${addr.isDefault ? "border-2 border-orange-300" : ""}`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-orange-500" />
                    <span className="font-bold text-gray-900 text-sm">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="badge badge-orange text-xs">
                        Default
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => deleteAddress(addr._id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm text-gray-700 space-y-0.5">
                  <p>{addr.street}</p>
                  <p>
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                  <p>{addr.country}</p>
                </div>
              </div>
            ))}
          </div>
          {addresses.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <MapPin className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p>No addresses saved yet</p>
            </div>
          )}
        </div>
      )}

      {activeTab === "security" && (
        <div className="max-w-md">
          <div className="card p-6">
            <h2 className="font-bold text-gray-900 mb-5">Change Password</h2>
            <form onSubmit={changePassword} className="space-y-4">
              {[
                ["current", "Current Password"],
                ["new", "New Password"],
                ["confirm", "Confirm Password"],
              ].map(([k, label]) => (
                <div key={k}>
                  <label className="label">{label}</label>
                  <input
                    type="password"
                    value={(passwords as any)[k]}
                    onChange={(e) =>
                      setPasswords((p) => ({ ...p, [k]: e.target.value }))
                    }
                    className="input"
                    required
                    minLength={6}
                  />
                </div>
              ))}
              <button
                type="submit"
                disabled={loading}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Change Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
