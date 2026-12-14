import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Upload,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Users,
  ScanLine,
} from 'lucide-react';
import { sanitizeText } from '../utils/security';
import { triggerHaptic } from '../lib/nativeBridge';

function parseReceiptText(rawText) {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  // 1. Merchant guess: first readable non-numeric header line
  const merchantLine =
    lines.find((l) => /[a-zA-Z]{3,}/.test(l) && !/^(tax|gst|invoice|receipt|bill|date|tel|ph)/i.test(l)) ||
    'Scanned Receipt';
  const merchant = sanitizeText(merchantLine.replace(/[^a-zA-Z0-9\s&'.-]/g, '').trim(), 48) || 'Scanned Receipt';

  // 2. Total amount extraction: prioritize lines with Total / Grand Total / Net Payable
  let amount = 0;
  const totalRegex = /(grand\s*total|net\s*payable|total\s*amount|bill\s*total|amount\s*due|payable|total)\D{0,16}(\d[\d,]*(?:\.\d{1,2})?)/i;
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(totalRegex);
    if (m) {
      const val = parseFloat(m[2].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0 && val < 10000000) {
        amount = Math.round(val);
        break;
      }
    }
  }

  // Fallback: largest currency-like number in text
  if (!amount) {
    const nums = [...(rawText || '').matchAll(/(?:₹|rs\.?|inr|\s)(\d[\d,]*(?:\.\d{1,2})?)/gi)]
      .map((m) => parseFloat(m[1].replace(/,/g, '')))
      .filter((v) => Number.isFinite(v) && v >= 10 && v < 1000000);
    if (nums.length) amount = Math.round(Math.max(...nums));
  }

  // 3. Bucket guess: Need vs Want
  const lower = (rawText || '').toLowerCase();
  const isNeed = /mart|supermarket|grocery|kirana|pharmacy|medical|hospital|clinic|milk|electricity|water|petrol|fuel|metro|book|stationery/.test(lower);
  const bucket = isNeed ? 'need' : 'want';

  return { merchant, amount, bucket };
}

export default function ReceiptScannerModal({
  isOpen,
  currencySymbol = '₹',
  onClose,
  onAddTransaction,
  onAddSplit,
}) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [bucket, setBucket] = useState('want');
  const [splitCount, setSplitCount] = useState(1);
  const [friendName, setFriendName] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError('Image is too large (max 8 MB).');
      return;
    }

    setError('');
    setProgress(5);
    setScanning(true);
    triggerHaptic('light');

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setProgress(Math.max(10, Math.round(m.progress * 100)));
          }
        },
      });
      const { data } = await worker.recognize(file);
      await worker.terminate();

      const text = data?.text || '';
      setRawText(text);
      const parsed = parseReceiptText(text);
      setTitle(parsed.merchant);
      setAmount(parsed.amount ? String(parsed.amount) : '');
      setBucket(parsed.bucket);
      setProgress(100);
      triggerHaptic('success');
    } catch {
      setError('Could not read receipt text automatically — you can still enter the total below.');
    } finally {
      setScanning(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    const num = Math.round(Number(amount) || 0);
    if (num <= 0) {
      setError('Please enter a valid receipt total.');
      return;
    }
    const cleanTitle = sanitizeText(title, 60) || 'Scanned Receipt';
    onAddTransaction?.({
      title: cleanTitle,
      amount: num,
      type: 'expense',
      bucket,
      category: bucket === 'need' ? 'Essentials' : 'Dining & Lifestyle',
      date: new Date().toISOString().slice(0, 10),
    });

    if (splitCount > 1 && onAddSplit) {
      const share = Math.round(num / splitCount);
      const othersOwe = num - share;
      onAddSplit({
        person: sanitizeText(friendName, 40) || `${splitCount - 1} Friend(s)`,
        description: `${cleanTitle} (÷${splitCount} receipt split)`,
        amount: othersOwe,
        direction: 'owes_me',
      });
    }

    triggerHaptic('success');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/70 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-[#FFFDF5] border-[1.5px] sm:border-2 border-[#111111] shadow-[4px_4px_0px_#111111] sm:shadow-[8px_8px_0px_#111111] p-4 sm:p-6 space-y-4 sm:space-y-5 my-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD84D] border-2 border-[#111111] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#111111]">
                <ScanLine className="w-3 h-3" />
                On-Device Receipt OCR
              </div>
              <h2 className="mt-1.5 font-display text-xl font-extrabold text-[#111111]">
                Snap or Upload a Receipt
              </h2>
              <p className="text-xs text-[#444444] font-medium">
                Runs 100% locally in your browser/app — your bill photos are never uploaded to any server.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close scanner"
              className="w-9 h-9 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FFD84D] shadow-[2px_2px_0px_#111111] flex items-center justify-center text-[#111111] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Camera / Upload Dropzone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 rounded-2xl bg-[#00D67D] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-3 px-4 text-xs font-extrabold text-[#111111] transition cursor-pointer">
              <Camera className="w-4 h-4" />
              Take Receipt Photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            <label className="flex items-center justify-center gap-2 rounded-2xl bg-[#FFF9E6] hover:bg-[#FFD84D] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] py-3 px-4 text-xs font-extrabold text-[#111111] transition cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Bill Image
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {previewUrl && (
            <div className="flex items-center gap-3 rounded-2xl bg-white border-2 border-[#111111] p-3">
              <img
                src={previewUrl}
                alt="Receipt preview"
                className="w-16 h-16 rounded-xl object-cover border-2 border-[#111111] shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-[#111111]">
                  <span>{scanning ? 'Scanning receipt text...' : 'Scan complete!'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#FFF9E6] border border-[#111111] overflow-hidden">
                  <div
                    className="h-full bg-[#4F6BFF] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {rawText && !scanning && (
                  <div className="text-[10px] font-medium text-[#555555] truncate">
                    Detected: {rawText.replace(/\s+/g, ' ').slice(0, 80)}
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-[#FFE5D9] border-2 border-[#111111] px-3 py-2 text-xs font-bold text-[#111111]">
              <AlertCircle className="w-4 h-4 text-[#FF4D6D] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Review & Confirm Form */}
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="rounded-xl bg-[#FFF9E6] border border-[#E5E5E0] px-3 py-2 text-[11px] text-[#555555]">
              On-device OCR can misread crumpled or low-light receipts — quickly review the merchant name and amount before saving.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#444444] mb-1">
                  Merchant / Bill Name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Third Wave Coffee"
                  className="w-full rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#111111]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#444444] mb-1">
                  Total Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border-2 border-[#111111] bg-white px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#111111]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'need', label: 'Need (Essential)', bg: 'bg-[#D1FAE5]' },
                  { id: 'want', label: 'Want (Lifestyle)', bg: 'bg-[#FFE5D9]' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBucket(b.id)}
                    className={`rounded-xl border-2 border-[#111111] px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      bucket === b.id ? `${b.bg} shadow-[2px_2px_0px_#111111]` : 'bg-white text-[#555555]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#4F6BFF]" />
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setSplitCount(n)}
                    className={`rounded-lg border-2 border-[#111111] px-2 py-1 text-[11px] font-extrabold cursor-pointer ${
                      splitCount === n ? 'bg-[#FFD84D] text-[#111111]' : 'bg-white text-[#555555]'
                    }`}
                  >
                    {n === 1 ? 'Solo' : `÷${n}`}
                  </button>
                ))}
              </div>
            </div>

            {splitCount > 1 && (
              <div className="rounded-xl bg-[#DBEAFE] border-2 border-[#111111] p-3 flex flex-col sm:flex-row sm:items-center gap-2">
                <input
                  type="text"
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="Friend / Group name (e.g., Rohan & Kabir)"
                  className="flex-1 rounded-lg border-2 border-[#111111] bg-white px-3 py-1.5 text-xs font-bold text-[#111111]"
                />
                <span className="text-[11px] font-extrabold text-[#111111] whitespace-nowrap">
                  Owed to you: {currencySymbol}
                  {Math.max(0, Math.round((Number(amount) || 0) - (Number(amount) || 0) / splitCount)).toLocaleString('en-IN')}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={scanning}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#111111] text-white border-2 border-[#111111] shadow-[4px_4px_0px_#111111] py-3 text-sm font-extrabold transition cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4 text-[#FFD84D]" />
              Log Receipt to SpendWise
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
