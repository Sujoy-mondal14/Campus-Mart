import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ImageUploader from '../components/ImageUploader';

const CATEGORIES = [
  'Electronics',
  'Books',
  'Cycle & Mobility',
  'Hostel Essentials',
  'Stationery',
  'Fashion',
  'Other',
];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export default function Sell() {
  const { appwriteUser, dbUser } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState(CONDITIONS[1]);
  const [sellingPrice, setSellingPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [myItems, setMyItems] = useState([]);

  const fetchMyItems = useCallback(async () => {
    if (!appwriteUser?.$id) return;
    const { data } = await api.get('/products', {
      params: { seller: appwriteUser.$id, status: 'all', limit: 50 },
    });
    setMyItems(data.items || []);
  }, [appwriteUser?.$id]);

  useEffect(() => {
    fetchMyItems();
  }, [fetchMyItems]);

  if (!appwriteUser || !dbUser?.isPhoneVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-black rounded-xl p-6 text-center space-y-4">
          <h1 className="text-xl font-bold">Verification Required to Sell</h1>
          <p className="text-sm text-slate-600">
            Sign in and verify your phone number & IIITR roll number to post items.
          </p>
          <Link
            to="/auth?mode=login"
            className="inline-block px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Go to Sign In / Verify
          </Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (photos.length < 1) {
      setError('Please upload at least 1 photo.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/products', {
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        sellingPrice: Number(sellingPrice),
        originalPrice: Number(originalPrice),
        photos,
      });
      setTitle('');
      setDescription('');
      setSellingPrice('');
      setOriginalPrice('');
      setPhotos([]);
      setSuccess('Listing published!');
      await fetchMyItems();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to publish listing');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteListing = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      setMyItems((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete listing');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <section className="bg-white border border-black rounded-xl p-6 space-y-5">
        <h1 className="text-2xl font-bold">Sell an Item</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="sell-title" className="block text-sm font-medium mb-1">
              Title
            </label>
            <input
              id="sell-title"
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Casio FX-991EX Scientific Calculator"
              className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sell-category" className="block text-sm font-medium mb-1">
                Category
              </label>
              <select
                id="sell-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-condition" className="block text-sm font-medium mb-1">
                Condition
              </label>
              <select
                id="sell-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="sell-price" className="block text-sm font-medium mb-1">
                Selling Price (₹)
              </label>
              <input
                id="sell-price"
                type="number"
                min="0"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="sell-original-price" className="block text-sm font-medium mb-1">
                Original Price (₹)
              </label>
              <input
                id="sell-original-price"
                type="number"
                min="0"
                required
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sell-description" className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              id="sell-description"
              required
              rows={4}
              maxLength={3000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include age, defects, hostel pickup location..."
              className="w-full px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <span className="block text-sm font-medium mb-2">Photos</span>
            <ImageUploader photos={photos} onChange={setPhotos} />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-blue-700 bg-blue-50 border border-blue-300 rounded-lg px-3 py-2">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <Plus className="w-4 h-4" />
            {submitting ? 'Publishing...' : 'Add Item'}
          </button>
        </form>
      </section>

      {myItems.length > 0 && (
        <section className="bg-white border border-black rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold">Your Listings</h2>
          <div className="divide-y divide-slate-200">
            {myItems.map((item) => (
              <div key={item._id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.photos?.[0]?.secure_url}
                    alt={item.title}
                    className="w-12 h-12 rounded-lg object-cover border border-black shrink-0"
                  />
                  <div className="min-w-0">
                    <Link to={`/product/${item._id}`} className="font-medium text-sm hover:text-blue-700 truncate block">
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-600">
                      ₹{item.sellingPrice} • <span className="uppercase font-semibold">{item.status}</span>
                    </p>
                  </div>
                </div>
                {item.status !== 'sold' && (
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => handleDeleteListing(item._id)}
                    className="p-2 rounded-lg border border-black hover:bg-red-50 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
