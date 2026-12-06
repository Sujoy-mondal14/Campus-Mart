const { Client, Account } = require('node-appwrite');
const User = require('../models/User');

async function verifyAppwriteJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Missing Authorization Bearer token' });
    }

    // Mitigation 4: Instantiate a new request-scoped Appwrite Client per request
    const client = new Client()
      .setEndpoint(process.env.APPWRITE_ENDPOINT)
      .setProject(process.env.APPWRITE_PROJECT_ID)
      .setJWT(token);

    const account = new Account(client);
    const appwriteUser = await account.get();

    req.appwriteUser = appwriteUser;
    req.dbUser = await User.findOne({ appwriteUserId: appwriteUser.$id });
    return next();
  } catch (err) {
    console.error('verifyAppwriteJWT failed:', err.name, err.code, err.message, err.cause?.code || '');
    if (err.code === 401) {
      return res.status(401).json({ error: 'Invalid or expired Appwrite JWT' });
    }
    return res.status(502).json({ error: 'Appwrite authentication verification unavailable' });
  }
}

function requireVerifiedUser(req, res, next) {
  if (!req.dbUser) {
    return res.status(403).json({ error: 'Complete profile and roll number verification first' });
  }
  if (!req.dbUser.isPhoneVerified) {
    return res.status(403).json({ error: 'Phone OTP verification required' });
  }
  return next();
}

module.exports = { verifyAppwriteJWT, requireVerifiedUser };
