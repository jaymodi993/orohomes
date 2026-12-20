'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, MessageCircle, QrCode, Landmark, ShieldCheck } from 'lucide-react';
import { LISTING_FEE_TIERS, PAYMENT_CONFIG } from '@/lib/constants';
import { buildUpiUri, buildWhatsAppFeeUrl, formatINR } from '@/lib/format';
import { useToast } from './ToastProvider';

export default function PaymentInstructionsCard({
  pgName = '',
  feeAmount = 750,
  onFeeChange,
  utrReference = '',
  onUtrChange,
  compact = false,
}) {
  const { toast } = useToast();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    const upiUri = buildUpiUri({
      amount: feeAmount,
      note: `OroHomes Fee - ${pgName || 'New PG'}`.slice(0, 40),
    });
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 1,
      color: { dark: '#0f2942', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [feeAmount, pgName]);

  const copyText = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast(`${label} copied!`, 'success');
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      toast('Could not copy automatically.', 'error');
    }
  };

  return (
    <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/60 via-white to-slate-50 p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
            <ShieldCheck className="w-4 h-4" />
            Manual Listing Fee Verification
          </span>
          <h4 className="text-lg font-extrabold text-[#0f2942] mt-1">
            Flat ₹500–₹1,000 One-Time Listing Fee
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            No payment gateway fee. Pay directly via UPI / QR / bank transfer and submit your
            optional UTR ID. Your listing goes live as soon as Admin verifies it.
          </p>
        </div>
      </div>

      {/* Tier selector */}
      {onFeeChange && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {LISTING_FEE_TIERS.map((tier) => {
            const active = Number(feeAmount) === tier.amount;
            return (
              <button
                key={tier.amount}
                type="button"
                onClick={() => onFeeChange(tier.amount)}
                className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                  active
                    ? 'border-[#0d9488] bg-white ring-2 ring-[#0d9488]/20 shadow-sm'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold text-[#0f2942]">
                    {formatINR(tier.amount)}
                  </span>
                  {active && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#0d9488]" />
                  )}
                </div>
                <p className="text-xs font-bold text-slate-700 mt-1">{tier.label}</p>
                {!compact && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{tier.description}</p>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* QR + UPI & Bank details */}
      <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] gap-5 items-center">
        <div className="flex flex-col items-center bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt={`UPI QR code for ${formatINR(feeAmount)}`}
              className="w-40 h-40 rounded-lg"
            />
          ) : (
            <div className="w-40 h-40 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
              <QrCode className="w-10 h-10" />
            </div>
          )}
          <span className="text-[11px] font-bold text-[#0f2942] mt-2">
            Scan &amp; Pay {formatINR(feeAmount)}
          </span>
          <span className="text-[10px] text-slate-400">GPay · PhonePe · Paytm · BHIM</span>
        </div>

        <div className="space-y-3">
          {/* UPI ID */}
          <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Static UPI ID
              </span>
              <span className="text-sm font-mono font-bold text-[#0f2942] truncate block">
                {PAYMENT_CONFIG.upiId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyText(PAYMENT_CONFIG.upiId, 'UPI ID')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-xs font-bold text-[#0f2942] hover:text-[#0f766e] cursor-pointer shrink-0"
            >
              {copiedField === 'UPI ID' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedField === 'UPI ID' ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Bank Details */}
          <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <Landmark className="w-3.5 h-3.5 text-[#0d9488]" />
              Or Bank Transfer (IMPS / NEFT)
            </div>
            <p className="text-slate-700">
              <strong>{PAYMENT_CONFIG.accountName}</strong> · {PAYMENT_CONFIG.bankName}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-slate-600">
              <span>A/C: {PAYMENT_CONFIG.accountNumber}</span>
              <span>IFSC: {PAYMENT_CONFIG.ifsc}</span>
            </div>
          </div>

          {/* UTR input */}
          {onUtrChange && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UTR / Transaction Reference ID (optional now — can add later)
              </label>
              <input
                type="text"
                value={utrReference}
                onChange={(e) => onUtrChange(e.target.value)}
                placeholder="e.g., 435688771122"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-[#0f2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
              />
            </div>
          )}

          {/* WhatsApp screenshot shortcut */}
          <a
            href={buildWhatsAppFeeUrl({ pgName, amount: feeAmount, utr: utrReference })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
          >
            <MessageCircle className="w-4 h-4" />
            Send Payment Screenshot on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
