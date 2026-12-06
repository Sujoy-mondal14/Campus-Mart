const admin = require('firebase-admin');
const User = require('../models/User');

const ROLL_REGEX = /^\d{4}(UG|PG)\d{4}$/;

function getFirebaseAdmin() {
  if (!admin.apps.length) {
    // Mitigation 8: Normalize escaped newlines in FIREBASE_PRIVATE_KEY from env vars
    const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey,
      }),
    });
  }
  return admin;
}

async function syncUser(req, res, next) {
  try {
    const { appwriteUser } = req;
    if (!appwriteUser.phoneVerification) {
      return res.status(403).json({ error: 'Phone OTP verification is required before syncing account' });
    }

    const name = String(req.body.name || appwriteUser.name || '').trim();
    const rollNumber = String(req.body.rollNumber || '').trim().toUpperCase();
    const contactNumber = String(appwriteUser.phone || req.body.contactNumber || '').trim();

    if (!name) return res.status(400).json({ error: 'Name is required' });
    if (!ROLL_REGEX.test(rollNumber)) {
      return res.status(400).json({ error: 'Roll number must match ^\\d{4}(UG|PG)\\d{4}$ (e.g. 2025UG1007)' });
    }
    if (!contactNumber) return res.status(400).json({ error: 'Verified contact number is required' });

    const user = await User.findOneAndUpdate(
      { appwriteUserId: appwriteUser.$id },
      {
        $set: {
          appwriteUserId: appwriteUser.$id,
          name,
          email: appwriteUser.email,
          contactNumber,
          rollNumber,
          isPhoneVerified: true,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.json({ user });
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern || {})[0] || 'field';
      return res.status(409).json({ error: `Account with this ${field} already exists` });
    }
    return next(err);
  }
}

function getMe(req, res) {
  if (!req.dbUser) {
    return res.status(404).json({ error: 'User profile not synced' });
  }
  return res.json({ user: req.dbUser });
}

async function getFirebaseToken(req, res, next) {
  try {
    // Mitigation 3: Mint Firebase custom token with uid === appwriteUser.$id after JWT verification
    const firebaseAdmin = getFirebaseAdmin();
    const firebaseToken = await firebaseAdmin.auth().createCustomToken(req.appwriteUser.$id);
    return res.json({ firebaseToken });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getFirebaseAdmin, syncUser, getMe, getFirebaseToken };
