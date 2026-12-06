import { useState } from 'react';
import { Check, Copy, Heart } from 'lucide-react';

export default function DonatePage() {
  const [copied, setCopied] = useState(false);
  const upiId = import.meta.env.VITE_DEV_UPI_ID || 'developer@upi';

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10">
      <div className="bg-white border-2 border-black rounded-2xl p-6 text-center space-y-5 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
          <Heart className="w-3.5 h-3.5 fill-blue-600 text-blue-600" />
          Support CampusMart
        </div>

        <h1 className="text-2xl font-bold text-black">Buy the Developer a Coffee</h1>

        <p className="text-sm text-slate-600">
          Thank you for keeping CampusMart ad-free and zero-commission for our campus community!
        </p>

        <div className="mx-auto w-56 h-56 p-3 bg-white border-2 border-black rounded-xl flex items-center justify-center">
          <img
            src="/assets/dev-donate-qr.png"
            alt="Developer UPI QR Code"
            className="w-full h-full object-contain"
          />
        </div>

        <div className="text-left bg-slate-50 border border-black rounded-xl p-4 space-y-1.5 text-xs text-slate-700">
          <p className="font-semibold text-black">How to donate:</p>
          <p>1. Open any UPI app (GPay, PhonePe, Paytm, BHIM).</p>
          <p>2. Scan the QR code above or copy the UPI ID below.</p>
          <p>3. Enter any amount you wish and complete the transfer.</p>
        </div>

        <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-black bg-slate-50">
          <code className="text-sm font-semibold px-2 truncate">{upiId}</code>
          <button
            type="button"
            onClick={copyUpi}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied!' : 'Copy UPI ID'}
          </button>
        </div>
      </div>
    </div>
  );
}
