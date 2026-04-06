'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Plus, X, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { productApi, categoryApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function NewProductPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [categories, setCategories] = useState<any[]>([]);
  const [catLoading, setCatLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [form, setForm] = useState({
    name: '', description: '', shortDescription: '',
    price: '', comparePrice: '', costPrice: '',
    stock: '', sku: '', brand: '',
    category: '', subcategory: '',
    status: 'ACTIVE', isFeatured: false, isBestSeller: false,
    weight: '', warranty: '', returnPolicy: '',
    tags: [] as string[], images: [] as string[],
  });
  const [tagInput, setTagInput] = useState('');
  const [imageInput, setImageInput] = useState('');

  // Get subcategories of the currently selected category
  const selectedCategory = categories.find(c => c._id === form.category);
  const subcategories: any[] = selectedCategory?.subcategories || [];

  useEffect(() => {
    setMounted(true);
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'SELLER' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      router.push('/'); return;
    }

    // Load categories
    setCatLoading(true);
    categoryApi.getAll()
      .then(res => {
        // Backend wraps in { success, data: [...] }
        const data = res.data?.data;
        if (Array.isArray(data)) {
          setCategories(data);
        } else if (Array.isArray(res.data)) {
          // Fallback if not wrapped
          setCategories(res.data);
        } else {
          setCategories([]);
          toast.error('Could not load categories. Make sure the backend is running and seeded.');
        }
      })
      .catch(err => {
        toast.error('Failed to load categories: ' + (err.message || 'Server error'));
        setCategories([]);
      })
      .finally(() => setCatLoading(false));
  }, [user]);

  if (!mounted) return null;

  const setField = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm(f => ({
      ...f,
      [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value,
      // When category changes, reset subcategory
      ...(k === 'category' ? { subcategory: '' } : {}),
    }));

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm(f => ({ ...f, tags: [...f.tags, t] }));
      setTagInput('');
    }
  };

  const addImage = () => {
    if (imageInput.trim()) {
      setForm(f => ({ ...f, images: [...f.images, imageInput.trim()] }));
      setImageInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Product name is required'); return; }
    if (!form.price || Number(form.price) <= 0) { toast.error('Valid price is required'); return; }
    if (!form.stock && form.stock !== '0') { toast.error('Stock quantity is required'); return; }
    if (!form.category) { toast.error('Please select a category'); return; }

    setLoading(true);
    try {
      await productApi.create({
        ...form,
        price: Number(form.price),
        comparePrice: form.comparePrice ? Number(form.comparePrice) : undefined,
        costPrice: form.costPrice ? Number(form.costPrice) : undefined,
        stock: Number(form.stock),
        weight: form.weight ? Number(form.weight) : undefined,
      });
      toast.success('Product created successfully!');
      router.push('/seller/products');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create product');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/seller/products" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Add New Product</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-5">Basic Information</h2>
          <div className="space-y-4">
            <div>
              <label className="label">Product Name *</label>
              <input
                value={form.name}
                onChange={setField('name')}
                className="input"
                placeholder="e.g. Apple iPhone 15 Pro Max 256GB"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Brand</label>
                <input value={form.brand} onChange={setField('brand')} className="input" placeholder="e.g. Apple, Samsung, Nike" />
              </div>
              <div>
                <label className="label">SKU / Product Code</label>
                <input value={form.sku} onChange={setField('sku')} className="input" placeholder="e.g. APP-IP15-256-BLK" />
              </div>
            </div>
            <div>
              <label className="label">Short Description</label>
              <input
                value={form.shortDescription}
                onChange={setField('shortDescription')}
                className="input"
                placeholder="Brief 1-2 line summary shown in product listings"
              />
            </div>
            <div>
              <label className="label">Full Description</label>
              <textarea
                value={form.description}
                onChange={setField('description')}
                className="input min-h-[160px] resize-y"
                placeholder="Detailed description with features, specifications, what's in the box..."
              />
            </div>
          </div>
        </div>

        {/* Pricing & Stock */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-5">Pricing & Inventory</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Selling Price (₹) *</label>
              <input
                type="number"
                value={form.price}
                onChange={setField('price')}
                className="input"
                placeholder="0.00"
                min="0"
                step="0.01"
                required
              />
            </div>
            <div>
              <label className="label">MRP / Compare Price (₹)</label>
              <input
                type="number"
                value={form.comparePrice}
                onChange={setField('comparePrice')}
                className="input"
                placeholder="Original price (shows strikethrough)"
                min="0"
              />
            </div>
            <div>
              <label className="label">Cost Price (₹)</label>
              <input
                type="number"
                value={form.costPrice}
                onChange={setField('costPrice')}
                className="input"
                placeholder="Your cost (not shown to customers)"
                min="0"
              />
            </div>
            <div>
              <label className="label">Stock Quantity *</label>
              <input
                type="number"
                value={form.stock}
                onChange={setField('stock')}
                className="input"
                placeholder="How many units available"
                min="0"
                required
              />
            </div>
            <div>
              <label className="label">Weight (kg)</label>
              <input
                type="number"
                value={form.weight}
                onChange={setField('weight')}
                className="input"
                placeholder="0.5"
                step="0.01"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Category */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-5">Category & Visibility</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category dropdown */}
            <div>
              <label className="label">Category *</label>
              {catLoading ? (
                <div className="input flex items-center gap-2 text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading categories...
                </div>
              ) : categories.length === 0 ? (
                <div>
                  <div className="input bg-red-50 border-red-200 text-red-600 text-sm">
                    No categories found. Please run the seed script first.
                  </div>
                  <p className="text-xs text-red-500 mt-1">
                    Run: <code className="bg-gray-100 px-1 rounded">npx ts-node src/utils/seed.ts</code> in the backend folder
                  </p>
                </div>
              ) : (
                <select
                  value={form.category}
                  onChange={setField('category')}
                  className="input"
                  required
                >
                  <option value="">— Select a Category —</option>
                  {categories.map((c: any) => (
                    <option key={c._id} value={c._id}>
                      {c.icon ? `${c.icon} ` : ''}{c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Subcategory - dynamic based on selected category */}
            <div>
              <label className="label">Subcategory</label>
              {subcategories.length > 0 ? (
                <select
                  value={form.subcategory}
                  onChange={setField('subcategory')}
                  className="input"
                >
                  <option value="">— Select a Subcategory (optional) —</option>
                  {subcategories.map((sub: any) => (
                    <option key={sub.slug} value={sub.slug}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={form.subcategory}
                  onChange={setField('subcategory')}
                  className="input"
                  placeholder={form.category ? "Type subcategory name (optional)" : "Select a category first"}
                  disabled={!form.category}
                />
              )}
              {form.category && subcategories.length > 0 && (
                <p className="text-xs text-gray-400 mt-1">{subcategories.length} subcategories available</p>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="label">Product Status</label>
              <select value={form.status} onChange={setField('status')} className="input">
                <option value="ACTIVE">✅ Active — visible to customers</option>
                <option value="DRAFT">📝 Draft — hidden, work in progress</option>
                <option value="INACTIVE">❌ Inactive — temporarily unlisted</option>
              </select>
            </div>

            {/* Checkboxes */}
            <div className="flex flex-col gap-3 justify-center">
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={setField('isFeatured')}
                  className="w-4 h-4 accent-orange-500"
                />
                <div>
                  <p className="text-sm font-semibold text-gray-800">⭐ Featured Product</p>
                  <p className="text-xs text-gray-400">Show on homepage featured section</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
                <input
                  type="checkbox"
                  checked={form.isBestSeller}
                  onChange={setField('isBestSeller')}
                  className="w-4 h-4 accent-orange-500"
                />
                <div>
                  <p className="text-sm font-semibold text-gray-800">🔥 Best Seller</p>
                  <p className="text-xs text-gray-400">Show Best Seller badge on product</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Images */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-2">Product Images</h2>
          <p className="text-sm text-gray-500 mb-4">Add image URLs. Tip: use Unsplash (https://images.unsplash.com/photo-...?w=800&q=80) or any public image URL.</p>
          <div className="flex gap-2 mb-3">
            <input
              value={imageInput}
              onChange={e => setImageInput(e.target.value)}
              className="input flex-1"
              placeholder="Paste image URL here and press Enter or click Add"
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addImage())}
            />
            <button type="button" onClick={addImage} className="btn-primary py-2 px-4 text-sm flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="w-4 h-4" /> Add Image
            </button>
          </div>
          {form.images.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {form.images.map((img, i) => (
                <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 group border-2 border-transparent hover:border-orange-300 transition-all">
                  <img src={img} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/100?text=Error'; }} />
                  <button
                    type="button"
                    onClick={() => setForm(f => ({ ...f, images: f.images.filter((_, j) => j !== i) }))}
                    className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  {i === 0 && (
                    <div className="absolute bottom-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded-md font-medium">Main</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center text-gray-400">
              <p className="text-sm">No images added yet. Add at least one image.</p>
            </div>
          )}
        </div>

        {/* Tags & Additional */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-5">Tags & Additional Info</h2>
          <div className="mb-5">
            <label className="label">Tags <span className="text-gray-400 font-normal">(helps with search)</span></label>
            <div className="flex gap-2">
              <input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                className="input flex-1"
                placeholder="Type a tag and press Enter (e.g. smartphone, 5g, apple)"
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              />
              <button type="button" onClick={addTag} className="btn-secondary py-2 px-4 text-sm">Add</button>
            </div>
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {form.tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1 bg-orange-50 text-orange-600 border border-orange-200 text-xs px-3 py-1 rounded-full font-medium">
                    {tag}
                    <button type="button" onClick={() => setForm(f => ({ ...f, tags: f.tags.filter(t => t !== tag) }))} className="hover:text-red-500">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Warranty</label>
              <input value={form.warranty} onChange={setField('warranty')} className="input" placeholder="e.g. 1 year manufacturer warranty" />
            </div>
            <div>
              <label className="label">Return Policy</label>
              <input value={form.returnPolicy} onChange={setField('returnPolicy')} className="input" placeholder="e.g. 7-day easy replacement" />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-4 justify-end pb-8">
          <Link href="/seller/products" className="btn-secondary px-8 py-3">Cancel</Link>
          <button
            type="submit"
            disabled={loading || catLoading}
            className="btn-primary px-8 py-3 flex items-center gap-2 min-w-[160px] justify-center"
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : '✅ Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
