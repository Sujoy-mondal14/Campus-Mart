import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CheckCircle2, IndianRupee, Send, Star, XCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Chat() {
  const { appwriteUser, dbUser, firebaseReady } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedRoomId = searchParams.get('room') || '';

  const [rooms, setRooms] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [offerAmount, setOfferAmount] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState('');

  const [ratingScore, setRatingScore] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingSaved, setRatingSaved] = useState(false);

  useEffect(() => {
    if (!firebaseReady || !appwriteUser?.$id) return undefined;
    const q = query(
      collection(db, 'rooms'),
      where('participants', 'array-contains', appwriteUser.$id)
    );
    return onSnapshot(q, (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      setRooms(list);
      if (!selectedRoomId && list.length) {
        setSearchParams({ room: list[0].id }, { replace: true });
      }
    });
  }, [firebaseReady, appwriteUser?.$id, selectedRoomId, setSearchParams]);

  useEffect(() => {
    if (!firebaseReady || !selectedRoomId) {
      setMessages([]);
      return undefined;
    }
    setRatingSaved(false);
    const q = query(
      collection(db, 'rooms', selectedRoomId, 'messages'),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [firebaseReady, selectedRoomId]);

  if (!appwriteUser || !dbUser?.isPhoneVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-white border border-black rounded-xl p-6 text-center space-y-4">
          <h1 className="text-xl font-bold">Sign In to Access Campus Chat</h1>
          <Link
            to="/auth?mode=login"
            className="inline-block px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            Sign In / Verify
          </Link>
        </div>
      </div>
    );
  }

  const activeRoom = rooms.find((r) => r.id === selectedRoomId);
  const isSeller = activeRoom?.sellerId === appwriteUser.$id;

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeRoom) return;
    setError('');
    try {
      await addDoc(collection(db, 'rooms', activeRoom.id, 'messages'), {
        senderId: appwriteUser.$id,
        type: 'text',
        text: text.trim(),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'rooms', activeRoom.id), {
        lastMessage: text.trim(),
        updatedAt: serverTimestamp(),
      });
      setText('');
    } catch (err) {
      setError(err.message || 'Failed to send message');
    }
  };

  const sendOffer = async (e) => {
    e.preventDefault();
    const amount = Number(offerAmount);
    if (!activeRoom || Number.isNaN(amount) || amount <= 0) return;
    setError('');
    try {
      await addDoc(collection(db, 'rooms', activeRoom.id, 'messages'), {
        senderId: appwriteUser.$id,
        type: 'offer',
        text: `Offer of ₹${amount}`,
        offerAmount: amount,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'rooms', activeRoom.id), {
        lastMessage: `Offer: ₹${amount}`,
        updatedAt: serverTimestamp(),
      });
      setOfferAmount('');
    } catch (err) {
      setError(err.message || 'Failed to send offer');
    }
  };

  const handleAcceptOffer = async (amount) => {
    if (!activeRoom) return;
    setBusyAction(true);
    setError('');
    try {
      await api.post('/orders/accept', {
        productId: activeRoom.productId,
        buyerAppwriteId: activeRoom.buyerId,
        agreedPrice: amount,
        chatRoomId: activeRoom.id,
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not accept offer');
    } finally {
      setBusyAction(false);
    }
  };

  const handleRejectOffer = async (amount) => {
    if (!activeRoom) return;
    setError('');
    try {
      await addDoc(collection(db, 'rooms', activeRoom.id, 'messages'), {
        senderId: appwriteUser.$id,
        type: 'offer_rejected',
        text: `Offer of ₹${amount} declined`,
        offerAmount: amount,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'rooms', activeRoom.id), {
        lastMessage: `Offer of ₹${amount} declined`,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setError(err.message || 'Failed to decline offer');
    }
  };

  const submitRating = async (e) => {
    e.preventDefault();
    if (!activeRoom?.orderId) return;
    setError('');
    try {
      await api.post('/ratings', {
        orderId: activeRoom.orderId,
        score: ratingScore,
        comment: ratingComment.trim(),
      });
      setRatingSaved(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Rating submission failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-white border border-black rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[70vh]">
        <aside className="border-b md:border-b-0 md:border-r border-black bg-slate-50">
          <div className="p-4 bg-black text-white font-semibold text-sm">Deal Rooms</div>
          {rooms.length === 0 ? (
            <p className="p-4 text-sm text-slate-600">No conversations yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {rooms.map((room) => (
                <li key={room.id}>
                  <button
                    type="button"
                    onClick={() => setSearchParams({ room: room.id })}
                    className={`w-full text-left p-4 hover:bg-blue-50 transition-colors ${
                      room.id === selectedRoomId ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase text-black">
                        {room.sellerId === appwriteUser.$id ? 'Selling' : 'Buying'}
                      </span>
                      {room.orderId && (
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                          SOLD
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium truncate mt-1">{room.lastMessage || room.productId}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="md:col-span-2 flex flex-col">
          {!activeRoom ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-600">
              Select a deal room to start chatting.
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-black flex items-center justify-between bg-white">
                <div>
                  <p className="text-sm font-bold">Room: {activeRoom.productId}</p>
                  <p className="text-xs text-slate-600">
                    {isSeller ? 'Chatting with Buyer' : 'Chatting with Seller'}
                  </p>
                </div>
                <Link
                  to={`/product/${activeRoom.productId}`}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  View Listing
                </Link>
              </div>

              {activeRoom.orderId && (
                <div className="p-4 bg-blue-50 border-b border-black space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-blue-800 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Order #{activeRoom.orderId.slice(-6)} Confirmed
                    </span>
                    <Link to="/profile" className="text-xs font-semibold text-blue-700 underline">
                      View Orders
                    </Link>
                  </div>

                  {!ratingSaved ? (
                    <form onSubmit={submitRating} className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold">Rate counterparty:</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            aria-label={`Rate ${n} stars`}
                            onClick={() => setRatingScore(n)}
                            className="p-0.5"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                n <= ratingScore ? 'text-blue-600 fill-blue-600' : 'text-slate-400'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Quick review (optional)"
                        value={ratingComment}
                        onChange={(e) => setRatingComment(e.target.value)}
                        className="flex-1 min-w-[140px] px-2.5 py-1 rounded border border-black text-xs bg-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        Submit Rating
                      </button>
                    </form>
                  ) : (
                    <p className="text-xs font-semibold text-blue-700">Thanks! Your rating was recorded.</p>
                  )}
                </div>
              )}

              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[50vh] bg-slate-50">
                {messages.map((m) => {
                  const mine = m.senderId === appwriteUser.$id;
                  if (m.type === 'offer' || m.type === 'offer_accepted' || m.type === 'offer_rejected') {
                    return (
                      <div
                        key={m.id}
                        className={`max-w-xs rounded-xl border border-black p-3 space-y-2 ${
                          m.type === 'offer_accepted'
                            ? 'bg-blue-600 text-white'
                            : m.type === 'offer_rejected'
                            ? 'bg-slate-200 text-black'
                            : 'bg-white text-black'
                        } ${mine ? 'ml-auto' : ''}`}
                      >
                        <p className="text-xs font-bold uppercase tracking-wide">
                          {m.type === 'offer'
                            ? 'Offer Proposed'
                            : m.type === 'offer_accepted'
                            ? 'Offer Accepted'
                            : 'Offer Declined'}
                        </p>
                        <p className="text-lg font-bold">₹{m.offerAmount}</p>
                        {m.type === 'offer' && isSeller && !activeRoom.orderId && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleAcceptOffer(m.offerAmount)}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busyAction}
                              onClick={() => handleRejectOffer(m.offerAmount)}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-black bg-white hover:bg-slate-100 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={m.id}
                      className={`max-w-md px-3.5 py-2 rounded-xl text-sm border border-black ${
                        mine ? 'ml-auto bg-black text-white' : 'bg-white text-black'
                      }`}
                    >
                      {m.text}
                    </div>
                  );
                })}
              </div>

              {error && (
                <p role="alert" className="px-4 py-2 text-xs text-red-700 bg-red-50 border-t border-red-200">
                  {error}
                </p>
              )}

              <div className="p-3 border-t border-black bg-white space-y-2">
                {!isSeller && !activeRoom.orderId && (
                  <form onSubmit={sendOffer} className="flex gap-2">
                    <div className="relative flex-1">
                      <IndianRupee className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                      <input
                        type="number"
                        min="1"
                        placeholder="Propose offer amount"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg border border-black bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold"
                    >
                      Send Offer
                    </button>
                  </form>
                )}

                <form onSubmit={sendMessage} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-black bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
