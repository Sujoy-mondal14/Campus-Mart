import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import api from '../api/axios';
import FloatingChatButton from '../components/FloatingChatButton';

const CATEGORIES = [
  'All',
  'Electronics',
  'Books',
  'Cycle & Mobility',
  'Hostel Essentials',
  'Stationery',
  'Fashion',
  'Other',
];

export default function Home() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [q, setQ] = useState('');
  const [appliedQ, setAppliedQ] = useState('');
  const [category, setCategory] = useState('All');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const sentinelRef = useRef(null);

  const fetchProducts = useCallback(async (targetPage, append) => {
    if (append) setLoadingMore(true);
    else setLoading(true);

    try {
      const { data } = await api.get('/products', {
        skipAuth: true,
        params: {
          page: targetPage,
          limit: 12,
          q: appliedQ || undefined,
          category: category === 'All' ? undefined : category,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          status: 'available',
        },
      });
      setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      setPage(data.page);
      setHasMore(data.hasMore);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [appliedQ, category, minPrice, maxPrice]);

  useEffect(() => {
    fetchProducts(1, false);
  }, [fetchProducts]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loadingMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchProducts(page + 1, true);
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, page, fetchProducts]);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedQ(q.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <section className="bg-white border border-black rounded-xl p-4 space-y-4">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              enterKeyHint="search"
              aria-label="Search campus listings"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search laptops, cycles, textbooks..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </div>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-black bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            aria-label="Minimum price"
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-28 px-3 py-1.5 rounded-lg border border-black bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum price"
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-28 px-3 py-1.5 rounded-lg border border-black bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-72 rounded-xl border border-black bg-white animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-black rounded-xl p-10 text-center space-y-2">
          <p className="font-semibold text-lg">No listings match your filters</p>
          <p className="text-sm text-slate-600">Try clearing filters or be the first to post an item.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => {
            const discount =
              item.originalPrice > item.sellingPrice && item.originalPrice > 0
                ? Math.round(((item.originalPrice - item.sellingPrice) / item.originalPrice) * 100)
                : 0;

            return (
              <Link
                key={item._id}
                to={`/product/${item._id}`}
                className="group bg-white border border-black rounded-xl overflow-hidden hover:shadow-md transition-shadow flex flex-col focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <div className="relative aspect-[4/3] bg-slate-100 border-b border-black overflow-hidden">
                  <img
                    src={item.photos?.[0]?.secure_url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                  />
                  {discount > 0 && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-blue-600 text-white text-xs font-bold">
                      {discount}% OFF
                    </span>
                  )}
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 text-white text-xs">
                    {item.condition}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium mb-1.5">
                      {item.category}
                    </span>
                    <h2 className="font-semibold text-base line-clamp-2 text-black">{item.title}</h2>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-black">₹{item.sellingPrice}</span>
                      {item.originalPrice > item.sellingPrice && (
                        <span className="text-xs text-slate-500 line-through">₹{item.originalPrice}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-200">
                      <span className="font-medium text-black">{item.seller?.rollNumber}</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-blue-600 fill-blue-600" />
                        {item.seller?.ratingSummary?.count
                          ? `${item.seller.ratingSummary.average} (${item.seller.ratingSummary.count})`
                          : 'New'}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div ref={sentinelRef} className="flex justify-center py-4">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => fetchProducts(page + 1, true)}
            className="px-5 py-2 rounded-lg border border-black bg-white hover:bg-blue-50 text-sm font-semibold"
          >
            {loadingMore ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}

      <FloatingChatButton />
    </div>
  );
}
