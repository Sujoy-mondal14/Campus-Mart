import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function ProfileOrders() {
  const { appwriteUser, dbUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!dbUser?.isPhoneVerified) return;
    api
      .get('/orders')
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => setError('Could not load orders'));
  }, [dbUser?.isPhoneVerified]);

  if (!appwriteUser || !dbUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <Link to="/auth?mode=login" className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold">
          Sign In to View Profile
        </Link>
      </div>
    );
  }

  const submitRating = async (orderId) => {
    setError('');
    try {
      const score = scores[orderId] || 5;
      const comment = comments[orderId] || '';
      const { data } = await api.post('/ratings', { orderId, score, comment });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, myRating: data.rating } : o))
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit rating');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <section className="bg-white border border-black rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{dbUser.name}</h1>
          <p className="text-sm text-slate-600">
            {dbUser.rollNumber} • {dbUser.email} • {dbUser.contactNumber}
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2">
          <Star className="w-5 h-5 text-blue-600 fill-blue-600" />
          <span className="font-bold text-lg">{dbUser.ratingSummary?.average || 0}</span>
          <span className="text-xs text-slate-600">({dbUser.ratingSummary?.count || 0} ratings)</span>
        </div>
      </section>

      <section className="bg-white border border-black rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold">Orders & Ratings</h2>
        {error && <p className="text-sm text-red-700">{error}</p>}
        {orders.length === 0 ? (
          <p className="text-sm text-slate-600">No completed orders yet.</p>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isBuyer = order.buyerAppwriteId === appwriteUser.$id;
              const counterparty = isBuyer ? order.seller : order.buyer;
              const currentScore = scores[order._id] || 5;

              return (
                <div key={order._id} className="border border-black rounded-xl p-4 space-y-3 bg-slate-50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{order.product?.title}</p>
                      <p className="text-xs text-slate-600">
                        {isBuyer ? 'Bought from' : 'Sold to'} {counterparty?.name} ({counterparty?.rollNumber}) • ₹{order.agreedPrice}
                      </p>
                    </div>
                    <Link
                      to={`/chat?room=${order.chatRoomId}`}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Open Chat Room
                    </Link>
                  </div>

                  {order.myRating ? (
                    <p className="text-xs font-semibold text-blue-700">
                      You rated {order.myRating.score}/5 {order.myRating.comment ? `— "${order.myRating.comment}"` : ''}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setScores((s) => ({ ...s, [order._id]: n }))}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= currentScore ? 'text-blue-600 fill-blue-600' : 'text-slate-400'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Comment (optional)"
                        value={comments[order._id] || ''}
                        onChange={(e) => setComments((c) => ({ ...c, [order._id]: e.target.value }))}
                        className="flex-1 min-w-[160px] px-2.5 py-1 rounded border border-black text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => submitRating(order._id)}
                        className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        Rate
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
