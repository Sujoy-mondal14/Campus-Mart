import { useEffect, useRef, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { Camera, FolderOpen, Loader2, Trash2, X } from 'lucide-react';
import api from '../api/axios';

const MAX_PHOTOS = 10;
const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ImageUploader({ photos, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);

  const folderInputRef = useRef(null);
  const mobileCameraInputRef = useRef(null);
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const stopCameraTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Mitigation 7: Stop all MediaStream tracks on component unmount
  useEffect(() => () => stopCameraTracks(), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (cameraOpen && !dialog.open) dialog.showModal();
    else if (!cameraOpen && dialog.open) dialog.close();
  }, [cameraOpen]);

  const processAndUploadFiles = async (fileList) => {
    setError('');
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    if (photos.length + incoming.length > MAX_PHOTOS) {
      setError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    setUploading(true);
    try {
      const uploaded = [];
      for (const rawFile of incoming) {
        if (!ALLOWED_TYPES.includes(rawFile.type)) {
          throw new Error('Only JPEG, PNG, and WebP images are supported.');
        }

        const compressed = await imageCompression(rawFile, {
          maxSizeMB: 1.8,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
        });

        if (compressed.size > MAX_BYTES) {
          throw new Error(`${rawFile.name} exceeds 2 MB even after compression.`);
        }

        // Mitigation 1: Fetch short-lived Cloudinary signature, then upload directly from browser
        const { data: sig } = await api.post('/uploads/signature');
        const formData = new FormData();
        formData.append('file', compressed);
        formData.append('api_key', sig.apiKey);
        formData.append('timestamp', String(sig.timestamp));
        formData.append('signature', sig.signature);
        formData.append('folder', sig.folder);

        const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
          method: 'POST',
          body: formData,
        });
        if (!res.ok) throw new Error('Cloudinary upload failed');
        const payload = await res.json();
        uploaded.push({ secure_url: payload.secure_url, public_id: payload.public_id });
      }
      onChange([...photos, ...uploaded]);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const openDesktopCamera = async () => {
    setError('');
    // Mitigation 7: Check HTTPS secure context and MediaDevices availability; fall back to folder upload
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera requires HTTPS and browser camera support. Use folder upload instead.');
      folderInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      });
    } catch {
      stopCameraTracks();
      setError('Camera access denied or unavailable. Falling back to folder upload.');
      folderInputRef.current?.click();
    }
  };

  const closeCamera = () => {
    stopCameraTracks();
    setCameraOpen(false);
  };

  const captureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    closeCamera();
    if (blob) {
      const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
      await processAndUploadFiles([file]);
    }
  };

  const removePhoto = async (publicId) => {
    setError('');
    try {
      // Mitigation 6: Delete Cloudinary asset immediately on photo removal
      await api.delete(`/uploads/${encodeURIComponent(publicId)}`);
      onChange(photos.filter((p) => p.public_id !== publicId));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete photo');
    }
  };

  const handleDialogClick = (e) => {
    if (!('closedBy' in HTMLDialogElement.prototype) && e.target === dialogRef.current) {
      const rect = dialogRef.current.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        closeCamera();
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          ref={mobileCameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            processAndUploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            processAndUploadFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          disabled={uploading || photos.length >= MAX_PHOTOS}
          onClick={() => mobileCameraInputRef.current?.click()}
          className="md:hidden inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-black bg-white text-sm font-medium hover:bg-blue-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <Camera className="w-4 h-4 text-blue-600" />
          Take Photo
        </button>

        <button
          type="button"
          disabled={uploading || photos.length >= MAX_PHOTOS}
          onClick={openDesktopCamera}
          className="hidden md:inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-black bg-white text-sm font-medium hover:bg-blue-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <Camera className="w-4 h-4 text-blue-600" />
          Camera
        </button>

        <button
          type="button"
          disabled={uploading || photos.length >= MAX_PHOTOS}
          onClick={() => folderInputRef.current?.click()}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOpen className="w-4 h-4" />}
          {uploading ? 'Uploading...' : `Choose Photos (${photos.length}/${MAX_PHOTOS})`}
        </button>
      </div>

      <p className="text-xs text-slate-600">JPEG, PNG, or WebP. Max 10 photos, compressed to ≤ 2 MB each.</p>

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {photos.map((photo) => (
            <div key={photo.public_id} className="relative group aspect-square rounded-lg overflow-hidden border border-black bg-white">
              <img src={photo.secure_url} alt="Uploaded item" className="w-full h-full object-cover" />
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => removePhoto(photo.public_id)}
                className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-black/80 text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="camera-dialog-title"
        onClose={closeCamera}
        onClick={handleDialogClick}
        className="w-full max-w-lg rounded-xl border-2 border-black bg-white p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-black text-white">
          <h1 id="camera-dialog-title" className="font-semibold text-base">Capture Photo</h1>
          <button
            type="button"
            aria-label="Close camera"
            onClick={closeCamera}
            className="p-1 rounded hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-lg bg-black aspect-video object-cover" />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={closeCamera}
              className="px-4 py-2 rounded-lg border border-black text-sm font-medium hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              autoFocus
              onClick={captureFrame}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
            >
              Capture & Upload
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
