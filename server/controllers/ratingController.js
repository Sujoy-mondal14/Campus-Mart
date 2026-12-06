const Order = require('../models/Order');
const Rating = require('../models/Rating');
const User = require('../models/User');

async function createRating(req, res, next) {
  try {
    const { orderId, score, comment = '' } = req.body;
    const raterAppwriteId = req.appwriteUser.$id;
    const numericScore = Number(score);

    if (!orderId || !Number.isInteger(numericScore) || numericScore < 1 || numericScore > 5) {
      return res.status(400).json({ error: 'orderId and integer score (1-5) are required' });
    }

    const order = await Order.findById(orderId);
    if (!order || order.status !== 'completed') {
      return res.status(404).json({ error: 'Completed order not found' });
    }

    let rateeId;
    let rateeAppwriteId;
    if (order.buyerAppwriteId === raterAppwriteId) {
      rateeId = order.seller;
      rateeAppwriteId = order.sellerAppwriteId;
    } else if (order.sellerAppwriteId === raterAppwriteId) {
      rateeId = order.buyer;
      rateeAppwriteId = order.buyerAppwriteId;
    } else {
      return res.status(403).json({ error: 'You are not a participant of this order' });
    }

    const rating = await Rating.create({
      order: order._id,
      rater: req.dbUser._id,
      ratee: rateeId,
      raterAppwriteId,
      rateeAppwriteId,
      score: numericScore,
      comment: String(comment).trim().slice(0, 500),
    });

    const [stats] = await Rating.aggregate([
      { $match: { ratee: rateeId } },
      { $group: { _id: '$ratee', avg: { $avg: '$score' }, count: { $sum: 1 } } },
    ]);

    await User.findByIdAndUpdate(rateeId, {
      $set: {
        ratingSummary: {
          average: stats ? Math.round(stats.avg * 10) / 10 : numericScore,
          count: stats ? stats.count : 1,
        },
      },
    });

    return res.status(201).json({ rating });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'You have already rated this order' });
    }
    return next(err);
  }
}

module.exports = { createRating };
