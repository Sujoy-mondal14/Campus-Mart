const express = require('express');
const { verifyAppwriteJWT, requireVerifiedUser } = require('../middleware/auth');
const { syncUser, getMe, getFirebaseToken } = require('../controllers/authController');
const { getUploadSignature, deleteUpload } = require('../controllers/uploadController');
const {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { acceptOffer, listMyOrders } = require('../controllers/orderController');
const { createRating } = require('../controllers/ratingController');

const router = express.Router();

router.post('/auth/sync', verifyAppwriteJWT, syncUser);
router.get('/auth/me', verifyAppwriteJWT, getMe);
router.post('/auth/firebase-token', verifyAppwriteJWT, requireVerifiedUser, getFirebaseToken);

router.post('/uploads/signature', verifyAppwriteJWT, requireVerifiedUser, getUploadSignature);
router.delete('/uploads/*', verifyAppwriteJWT, requireVerifiedUser, deleteUpload);

router.get('/products', listProducts);
router.get('/products/:id', getProduct);
router.post('/products', verifyAppwriteJWT, requireVerifiedUser, createProduct);
router.patch('/products/:id', verifyAppwriteJWT, requireVerifiedUser, updateProduct);
router.delete('/products/:id', verifyAppwriteJWT, requireVerifiedUser, deleteProduct);

router.post('/orders/accept', verifyAppwriteJWT, requireVerifiedUser, acceptOffer);
router.get('/orders', verifyAppwriteJWT, requireVerifiedUser, listMyOrders);

router.post('/ratings', verifyAppwriteJWT, requireVerifiedUser, createRating);

module.exports = router;
