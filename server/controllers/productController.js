const Product = require('../models/Product');
const { destroyCloudinaryAssets } = require('./uploadController');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function listProducts(req, res, next) {
  try {
    const { q, category, minPrice, maxPrice, status = 'available', seller } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (seller) filter.sellerAppwriteId = seller;

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.sellingPrice = {};
      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        filter.sellingPrice.$gte = Number(minPrice);
      }
      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        filter.sellingPrice.$lte = Number(maxPrice);
      }
      if (!Object.keys(filter.sellingPrice).length) delete filter.sellingPrice;
    }

    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name rollNumber ratingSummary appwriteUserId')
        .lean(),
      Product.countDocuments(filter),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return res.json({ items, page, totalPages, total, hasMore: page < totalPages });
  } catch (err) {
    return next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id)
      .populate('seller', 'name rollNumber ratingSummary appwriteUserId')
      .lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { title, description, category, condition, sellingPrice, originalPrice, photos } = req.body;
    const userPrefix = `campus-mart/${req.appwriteUser.$id}/`;

    if (!Array.isArray(photos) || photos.length < 1 || photos.length > 10) {
      return res.status(400).json({ error: 'Provide between 1 and 10 photos' });
    }
    const invalidPhoto = photos.some(
      (p) => !p?.secure_url || !p?.public_id || !String(p.public_id).startsWith(userPrefix)
    );
    if (invalidPhoto) {
      return res.status(400).json({ error: 'Invalid photo metadata or unauthorized Cloudinary folder' });
    }

    const product = await Product.create({
      seller: req.dbUser._id,
      sellerAppwriteId: req.appwriteUser.$id,
      title,
      description,
      category,
      condition,
      sellingPrice: Number(sellingPrice),
      originalPrice: Number(originalPrice),
      status: 'available',
      photos,
    });

    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    if (product.sellerAppwriteId !== req.appwriteUser.$id) {
      return res.status(403).json({ error: 'Not authorized to edit this listing' });
    }

    const allowed = ['title', 'description', 'category', 'condition', 'sellingPrice', 'originalPrice', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) product[key] = req.body[key];
    }

    if (Array.isArray(req.body.photos)) {
      const userPrefix = `campus-mart/${req.appwriteUser.$id}/`;
      const invalid = req.body.photos.some(
        (p) => !p?.secure_url || !p?.public_id || !String(p.public_id).startsWith(userPrefix)
      );
      if (invalid || req.body.photos.length < 1 || req.body.photos.length > 10) {
        return res.status(400).json({ error: 'Invalid photos array (1-10 owned images required)' });
      }
      const nextIds = new Set(req.body.photos.map((p) => p.public_id));
      const removedIds = product.photos.map((p) => p.public_id).filter((id) => !nextIds.has(id));
      product.photos = req.body.photos;
      await product.save();
      // Mitigation 6: Clean up removed Cloudinary assets
      await destroyCloudinaryAssets(removedIds);
      return res.json({ product });
    }

    await product.save();
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    if (product.sellerAppwriteId !== req.appwriteUser.$id) {
      return res.status(403).json({ error: 'Not authorized to delete this listing' });
    }
    if (product.status === 'sold') {
      return res.status(409).json({ error: 'Sold listings cannot be deleted' });
    }

    const publicIds = product.photos.map((p) => p.public_id);
    await product.deleteOne();
    // Mitigation 6: Clean up all Cloudinary assets on listing deletion
    await destroyCloudinaryAssets(publicIds);

    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
