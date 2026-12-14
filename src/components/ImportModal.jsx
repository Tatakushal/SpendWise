import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Upload,
  MessageSquareText,
  Sparkles,
  Check,
  Trash2,
  FileSpreadsheet,
} from 'lucide-react';

const SAMPLE_UPI_TEXT = `Rs. 240.00 debited from A/c XX4829 via UPI to Zomato on 2026-12-08
INR 15,000 credited to A/c XX4829 by Family Transfer on 2026-12-07
Rs. 1,250 debited via UPI to Blinkit Groceries on 2026-12-06
Rs. 199 debited via UPI to Spotify India on 2026-12-05`;

function guessBucketAndCategory(text, isCredit) {
  const lower = text.toLowerCase();
  if (isCredit) {
    if (lower.includes('salary') || lower.includes('payroll')) return { bucket: 'income', category: 'Salary / Paycheck' };
    if (lower.includes('family') || lower.includes('gift') || lower.includes('dad') || lower.includes('mom')) {
      return { bucket: 'income', category: 'Family Gift' };
    }
    return { bucket: 'income', category: 'Side Income / Cashback' };
  }
  if (/sip|mutual|zerodha|groww|ppf|rd|fd|savings/.test(lower)) {
    return { bucket: 'savings', category: 'Investments / SIP' };
  }
  if (/zomato|swiggy|starbucks|cafe|netflix|spotify|cinema|pvr|myntra|amazon|flipkart|mall|pizza/.test(lower)) {
    return { bucket: 'want', category: 'Dining & Hangouts' };
  }
  if (/blinkit|zepto|dmart|grocery|mess|uber|ola|metro|irctc|electricity|jio|airtel|rent|pharmacy|medical/.test(lower)) {
    return { bucket: 'need', category: 'Groceries & Essentials' };
  }
  return { bucket: 'need', category: 'General Expense' };
}

function parseSmsLines(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 200);

  const results = [];
  lines.forEach((line, idx) => {
    const amtMatch = line.match(/(?:rs\.?|inr|₹|\$|€|£)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i)
      || line.match(/([0-9,]+(?:\.[0-9]{1,2})?)\s*(?:rs\.?|inr|debited|credited)/i);
    if (!amtMatch) return;

    const amount = parseFloat(amtMatch[1].replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) return;

    const isCredit = /credited|received|deposited|refund|salary/i.test(line);
    const merchantMatch = line.match(/(?:to|at|by|from|via upi to)\s+([A-Za-z0-9 &._-]{2,32})/i);
    const dateMatch = line.match(/(\d{4}-\d{2}-\d{2})/);

    const title = merchantMatch
      ? merchantMatch[1].replace(/\s+on\s*$/i, '').trim()
      : isCredit
      ? 'UPI / Bank Credit'
      : 'UPI / Bank Debit';

    const { bucket, category } = guessBucketAndCategory(line, isCredit);
    results.push({
      id: `imp-${Date.now()}-${idx}`,
      selected: true,
      date: dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10),
      title,
      amount,
      bucket,
      category,
    });
  });
  return results;
}

function parseCsvText(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const results = [];
  lines.slice(1, 201).forEach((line, idx) => {
    const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 2) return;
    // Try to detect date, description, and numeric amount
    const dateCol = cols.find((c) => /^\d{4}-\d{2}-\d{2}$/.test(c)) || new Date().toISOString().slice(0, 10);
    const numCol = cols.find((c) => /^-?[\d,]+(?:\.\d{1,2})?$/.test(c.replace(/[₹$€£,\s]/g, '')));
    if (!numCol) return;
    const rawNum = parseFloat(numCol.replace(/[₹$€£,\s]/g, ''));
    if (!Number.isFinite(rawNum) || rawNum === 0) return;
    const title = cols.find((c) => c !== dateCol && c !== numCol && c.length > 1) || 'CSV Transaction';
    const isCredit = rawNum > 0 && /credit|income|salary|deposit/i.test(line);
    const { bucket, category } = guessBucketAndCategory(title, isCredit);
    results.push({
      id: `csv-${Date.now()}-${idx}`,
      selected: true,
      date: dateCol,
      title,
      amount: Math.abs(rawNum),
      bucket,
      category,
    });
  });
  return results;
}

export default function ImportModal({ isOpen, currencySymbol = '₹', onClose, onImportBatch }) {
  const [mode, setMode] = useState('sms');
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState([]);

  if (!isOpen) return null;

  const handleParseSms = () => {
    setParsed(parseSmsLines(rawText));
  };

  const handleLoadSample = () => {
    setRawText(SAMPLE_UPI_TEXT);
    setParsed(parseSmsLines(SAMPLE_UPI_TEXT));
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 512 * 1024) return; // Cap CSV uploads at 512 KB for safety
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '');
      setParsed(parseCsvText(content));
    };
    reader.readAsText(file);
  };

  const updateRow = (id, patch) => {
    setParsed((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id) => {
    setParsed((prev) => prev.filter((r) => r.id !== id));
  };

  const selectedRows = parsed.filter((r) => r.selected);

  const handleConfirmImport = () => {
    if (selectedRows.length === 0) return;
    onImportBatch(selectedRows);
    setParsed([]);
    setRawText('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white text-[#111111] border-[1.5px] sm:border-2 border-[#111111] shadow-[4px_4px_0px_#111111] sm:shadow-[7px_7px_0px_#111111] my-auto"
      >
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b-[1.5px] sm:border-b-2 border-[#111111] bg-[#00D67D]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#111111] shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#111111] truncate">
              Smart UPI SMS & CSV Importer
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close importer"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-white hover:bg-[#111111] hover:text-white border-[1.5px] sm:border-2 border-[#111111] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'sms', label: 'Paste UPI / Bank SMS', icon: MessageSquareText },
              { id: 'csv', label: 'Upload CSV Statement', icon: FileSpreadsheet },
            ].map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 border-[#111111] py-2.5 text-xs font-extrabold transition cursor-pointer ${
                    active ? 'bg-[#FFD84D] shadow-[3px_3px_0px_#111111]' : 'bg-[#FFF9E6] hover:bg-[#FFF3B0]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {mode === 'sms' ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#444444]">
                  Paste one or more UPI / Bank alert messages below:
                </span>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="text-xs font-extrabold text-[#4F6BFF] hover:underline cursor-pointer"
                >
                  Try sample UPI alerts →
                </button>
              </div>
              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. Rs. 240 debited via UPI to Zomato on 2026-12-08"
                className="w-full rounded-2xl border-2 border-[#111111] bg-[#FFF9E6] focus:bg-white p-3 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4F6BFF]"
              />
              <button
                type="button"
                onClick={handleParseSms}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] hover:bg-[#4F6BFF] text-white border-2 border-[#111111] shadow-[3px_3px_0px_#00D67D] px-4 py-2 text-xs font-extrabold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFD84D]" />
                Auto-Detect Transactions
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#111111] bg-[#FFF9E6] hover:bg-[#FFF3B0] p-8 cursor-pointer transition">
              <Upload className="w-7 h-7 text-[#4F6BFF]" />
              <span className="text-sm font-extrabold text-[#111111]">
                Click to select a .CSV bank statement
              </span>
              <span className="text-xs text-[#555555]">
                Auto-detects Date, Description, Amount, and Need/Want/Income buckets
              </span>
              <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="hidden" />
            </label>
          )}

          {parsed.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#111111]">
                <span>Detected {parsed.length} entries (edit any bucket before importing):</span>
                <span className="text-[#4F6BFF]">{selectedRows.length} selected</span>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {parsed.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl glass-subpanel p-2.5 flex flex-wrap items-center gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => updateRow(row.id, { selected: !row.selected })}
                      className={`w-5 h-5 rounded border-2 border-[#111111] flex items-center justify-center shrink-0 cursor-pointer ${
                        row.selected ? 'bg-[#00D67D]' : 'bg-white'
                      }`}
                    >
                      {row.selected && <Check className="w-3 h-3" />}
                    </button>
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) => updateRow(row.id, { title: e.target.value })}
                      className="flex-1 min-w-[120px] rounded-lg border border-[#111111] bg-white px-2 py-1 font-bold"
                    />
                    <select
                      value={row.bucket}
                      onChange={(e) => updateRow(row.id, { bucket: e.target.value })}
                      className="rounded-lg border border-[#111111] bg-white px-2 py-1 font-extrabold"
                    >
                      <option value="income">+ Income</option>
                      <option value="need">Need</option>
                      <option value="want">Want</option>
                      <option value="savings">Save</option>
                    </select>
                    <span className="font-extrabold text-[#111111] shrink-0">
                      {currencySymbol}{row.amount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      className="p-1 text-[#555555] hover:text-[#FF4D6D] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={selectedRows.length === 0}
                onClick={handleConfirmImport}
                className="w-full rounded-xl bg-[#4F6BFF] hover:bg-[#111111] border-2 border-[#111111] shadow-[4px_4px_0px_#111111] py-2.5 text-sm font-extrabold text-white transition cursor-pointer disabled:opacity-40"
              >
                Import {selectedRows.length} Entries & Sync Main Account →
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
