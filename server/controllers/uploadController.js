const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function getUploadSignature(req, res) {
  // Mitigation 1: Sign direct Cloudinary upload params only; no binaries hit Lambda
  const timestamp = Math.round(Date.now() / 1000);
  const folder = `campus-mart/${req.appwriteUser.$id}`;
  const paramsToSign = { timestamp, folder };
  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  return res.json({
    signature,
    timestamp,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
  });
}

async function deleteUpload(req, res, next) {
  try {
    const rawId = req.params.publicId || req.params[0] || '';
    const publicId = decodeURIComponent(rawId).replace(/^\/+/, '');
    const userPrefix = `campus-mart/${req.appwriteUser.$id}/`;

    // Mitigation 6: Restrict deletion strictly to the authenticated user's Cloudinary folder
    if (!publicId || !publicId.startsWith(userPrefix)) {
      return res.status(403).json({ error: 'Forbidden: cannot delete asset outside your folder' });
    }

    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return res.json({ deleted: true, publicId, result: result.result });
  } catch (err) {
    return next(err);
  }
}

async function destroyCloudinaryAssets(publicIds = []) {
  if (!publicIds.length) return;
  await Promise.allSettled(
    publicIds.map((id) => cloudinary.uploader.destroy(id, { resource_type: 'image' }))
  );
}

module.exports = { getUploadSignature, deleteUpload, destroyCloudinaryAssets };
