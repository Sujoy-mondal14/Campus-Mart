const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Rating = require('../models/Rating');
const { getFirebaseAdmin } = require('./authController');

async function acceptOffer(req, res, next) {
  try {
    const { productId, buyerAppwriteId, agreedPrice, chatRoomId } = req.body;
    const sellerAppwriteId = req.appwriteUser.$id;
    const price = Number(agreedPrice);

    if (!productId || !buyerAppwriteId || !chatRoomId || Number.isNaN(price) || price <= 0) {
      return res.status(400).json({ error: 'Valid productId, buyerAppwriteId, chatRoomId, and agreedPrice required' });
    }
    if (buyerAppwriteId === sellerAppwriteId) {
      return res.status(400).json({ error: 'Seller cannot accept an offer from themselves' });
    }
    if (chatRoomId !== `${productId}_${buyerAppwriteId}`) {
      return res.status(400).json({ error: 'Invalid chatRoomId format' });
    }

    const buyer = await User.findOne({ appwriteUserId: buyerAppwriteId });
    if (!buyer) {
      return res.status(404).json({ error: 'Buyer profile not found' });
    }

    // Mitigation 5: Atomic transition available -> sold prevents double-selling race conditions
    const product = await Product.findOneAndUpdate(
      { _id: productId, sellerAppwriteId, status: 'available' },
      { $set: { status: 'sold' } },
      { new: true }
    );

    if (!product) {
      return res.status(409).json({ error: 'Listing is no longer available or you are not the seller' });
    }

    let order;
    try {
      order = await Order.create({
        product: product._id,
        buyer: buyer._id,
        seller: req.dbUser._id,
        buyerAppwriteId,
        sellerAppwriteId,
        agreedPrice: price,
        chatRoomId,
        status: 'completed',
      });
    } catch (err) {
      await Product.updateOne({ _id: product._id, status: 'sold' }, { $set: { status: 'available' } });
      if (err.code === 11000) {
        return res.status(409).json({ error: 'Order already exists for this product' });
      }
      throw err;
    }

    const firebaseAdmin = getFirebaseAdmin();
    const db = firebaseAdmin.firestore();
    const roomRef = db.collection('rooms').doc(chatRoomId);
    const FieldValue = firebaseAdmin.firestore.FieldValue;

    await Promise.all([
      roomRef.set(
        {
          orderId: order._id.toString(),
          lastMessage: `Offer accepted at ₹${price}`,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),
      roomRef.collection('messages').add({
        senderId: sellerAppwriteId,
        type: 'offer_accepted',
        text: `Deal confirmed for ₹${price}`,
        offerAmount: price,
        createdAt: FieldValue.serverTimestamp(),
      }),
    ]);

    return res.status(201).json({ order, product });
  } catch (err) {
    return next(err);
  }
}

async function listMyOrders(req, res, next) {
  try {
    const uid = req.appwriteUser.$id;
    const orders = await Order.find({
      $or: [{ buyerAppwriteId: uid }, { sellerAppwriteId: uid }],
    })
      .sort({ createdAt: -1 })
      .populate('product', 'title photos sellingPrice category condition status')
      .populate('buyer', 'name rollNumber ratingSummary appwriteUserId')
      .populate('seller', 'name rollNumber ratingSummary appwriteUserId')
      .lean();

    const orderIds = orders.map((o) => o._id);
    const myRatings = await Rating.find({ order: { $in: orderIds }, raterAppwriteId: uid }).lean();
    const ratingMap = new Map(myRatings.map((r) => [r.order.toString(), r]));

    const enriched = orders.map((o) => ({
      ...o,
      myRating: ratingMap.get(o._id.toString()) || null,
    }));

    return res.json({ orders: enriched });
  } catch (err) {
    return next(err);
  }
}

module.exports = { acceptOffer, listMyOrders };
