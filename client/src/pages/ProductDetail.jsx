import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { MessageCircle, Star } from 'lucide-react';
import api from '../api/axios';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { appwriteUser, dbUser, ensureFirebaseAuth } = useAuth();
  const [product, setProduct] = useState(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [startingChat, setStartingChat] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/products/${id}`, { skipAuth: true })
      .then(({ data }) => setProduct(data.product))
      .catch(() => setError('Listing not found.'));
  }, [id]);

  const startChat = async () => {
    if (!appwriteUser || !dbUser?.isPhoneVerified) {
      navigate('/auth?mode=login');
      return;
    }
    if (product.sellerAppwriteId === appwriteUser.$id) {
      navigate('/chat');
      return;
    }

    setStartingChat(true);
    setError('');
    try {
      await ensureFirebaseAuth(appwriteUser.$id);
      const roomId = `${product._id}_${appwriteUser.$id}`;
      const roomRef = doc(db, 'rooms', roomId);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        await setDoc(roomRef, {
          productId: product._id,
          buyerId: appwriteUser.$id,
          sellerId: product.sellerAppwriteId,
          participants: [appwriteUser.$id, product.sellerAppwriteId],
          lastMessage: `Interested in ${product.title}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      navigate(`/chat?room=${roomId}`);
    } catch (err) {
      setError(err.message || 'Could not start chat');
    } finally {
      setStartingChat(false);
    }
  };

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        {error ? <p className="text-red-700 font-medium">{error}</p> : <p>Loading...</p>}
      </div>
    );
  }

  const discount =
    product.originalPrice > product.sellingPrice && product.originalPrice > 0
      ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
      : 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="bg-white border border-black rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="p-4 border-b md:border-b-0 md:border-r border-black space-y-3 bg-slate-50">
          <div className="aspect-square rounded-lg overflow-hidden border border-black bg-white">
            <img
              src={product.photos?.[activePhoto]?.secure_url}
              alt={product.title}
              className="w-full h-full object-contain"
            />
          </div>
          {product.photos?.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.photos.map((p, idx) => (
                <button
                  key={p.public_id}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className={`w-16 h-16 rounded-md overflow-hidden border-2 shrink-0 ${
                    idx === activePhoto ? 'border-blue-600' : 'border-black'
                  }`}
                >
                  <img src={p.secure_url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-semibold">
                {product.category}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-black text-white text-xs font-semibold">
                {product.condition}
              </span>
              <span className="px-2.5 py-0.5 rounded border border-black text-xs font-semibold uppercase">
                {product.status}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-black">{product.title}</h1>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold">₹{product.sellingPrice}</span>
              {product.originalPrice > product.sellingPrice && (
                <span className="text-base text-slate-500 line-through">₹{product.originalPrice}</span>
              )}
              {discount > 0 && (
                <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-xs font-bold">
                  {discount}% OFF
                </span>
              )}
            </div>

            <p className="text-sm text-slate-700 whitespace-pre-line">{product.description}</p>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold">{product.seller?.name}</p>
                <p className="text-xs text-slate-600">{product.seller?.rollNumber}</p>
              </div>
              <div className="inline-flex items-center gap-1 text-sm font-medium">
                <Star className="w-4 h-4 text-blue-600 fill-blue-600" />
                {product.seller?.ratingSummary?.count
                  ? `${product.seller.ratingSummary.average} (${product.seller.ratingSummary.count})`
                  : 'No ratings yet'}
              </div>
            </div>

            {error && <p className="text-sm text-red-700">{error}</p>}

            <button
              type="button"
              disabled={startingChat || product.status === 'sold'}
              onClick={startChat}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <MessageCircle className="w-4 h-4" />
              {product.status === 'sold'
                ? 'Sold Out'
                : startingChat
                ? 'Opening Chat...'
                : 'Chat & Make Offer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
