import React, { useState } from 'react';
import { Partner, Redemption } from '../types';
import { PartnerBadge } from './PartnerBadge';
import { Store, KeyRound, DollarSign, CheckCircle2, ShieldAlert, Smartphone, MessageSquare, History, RefreshCw, Zap } from 'lucide-react';

interface MerchantTerminalProps {
  partners: Partner[];
  recentRedemptions: Redemption[];
  onRedeemVoucher: (
    voucherCodeId: string,
    secret: string,
    amount: number,
    merchantId: string,
    channel: 'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE'
  ) => Promise<any>;
}

export const MerchantTerminal: React.FC<MerchantTerminalProps> = ({
  partners,
  recentRedemptions,
  onRedeemVoucher,
}) => {
  const merchants = partners.filter(p => p.role === 'MERCHANT' || p.role === 'BOTH');
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(merchants[0]?.id || 'p-merchant-1');

  const [voucherCodeId, setVoucherCodeId] = useState<string>('WR4829');
  const [secret, setSecret] = useState<string>('739');
  const [saleAmount, setSaleAmount] = useState<string>('6000');
  const [channel, setChannel] = useState<'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE'>('POS_KEYPAD');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [redemptionResult, setRedemptionResult] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentMerchant = partners.find(p => p.id === selectedMerchantId) || merchants[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setRedemptionResult(null);

    const numAmount = Number(saleAmount);
    if (!voucherCodeId || voucherCodeId.length < 5) {
      setErrorMessage('Please enter a valid Voucher ID (e.g. WR4829).');
      return;
    }
    if (!secret || secret.length !== 3) {
      setErrorMessage('Please enter the 3-digit secret provided by the buyer.');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      setErrorMessage('Please enter a valid sale amount in ₦.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onRedeemVoucher(
        voucherCodeId.trim().toUpperCase(),
        secret.trim(),
        numAmount,
        selectedMerchantId,
        channel
      );

      if (res.success) {
        setRedemptionResult(res);
      } else {
        setErrorMessage(res.error || 'Voucher redemption failed.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error executing atomic redemption.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Merchant Header Context */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-sky-100 text-sky-800 rounded-lg border border-sky-200">
                <Store className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-stone-900">POS Cash Partner — Merchant Cash-Out Terminal</h2>
            </div>
            <p className="text-sm text-stone-600">
              Redeems buyer vouchers and credits merchant pending balance atomically via Supabase Edge Function server-side verification.
            </p>
          </div>

          {/* Active Merchant Terminal Selector */}
          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 min-w-[280px]">
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Active Merchant POS Station:
            </label>
            <select
              value={selectedMerchantId}
              onChange={e => setSelectedMerchantId(e.target.value)}
              className="w-full bg-white border border-stone-300 text-stone-900 text-sm rounded-lg p-2 font-medium focus:ring-2 focus:ring-sky-600 focus:outline-none"
            >
              {merchants.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.partner_type} - {m.pos_terminal_id})
                </option>
              ))}
            </select>
            {currentMerchant && (
              <div className="mt-2 flex items-center justify-between text-xs border-t border-stone-200 pt-2">
                <span className="text-stone-600 font-medium">Pending Bal:</span>
                <span className="font-mono font-extrabold text-amber-800 text-sm bg-amber-50 px-2 py-0.5 rounded border border-amber-300">
                  ₦{currentMerchant.pending_balance.toLocaleString()}
                </span>
                <PartnerBadge type={currentMerchant.partner_type} terminalId={currentMerchant.pos_terminal_id} size="sm" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Keypad / Redemption Terminal */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-stone-900 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-sky-700" />
              Process Voucher Payment
            </h3>
            <span className="bg-stone-100 text-stone-700 border border-stone-300 px-2.5 py-1 rounded-md text-2xs font-mono font-semibold">
              Server-Side Edge Verification
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Input 1: Voucher Code ID */}
            <div>
              <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                Voucher Code ID (9-Char Format, e.g. WR4829) <span className="text-sky-700">*</span>
              </label>
              <input
                type="text"
                value={voucherCodeId}
                onChange={e => setVoucherCodeId(e.target.value.toUpperCase())}
                placeholder="WR4829"
                className="w-full px-4 py-3 bg-amber-50/70 border border-amber-300 rounded-xl text-amber-950 font-mono text-xl font-extrabold tracking-wider focus:ring-2 focus:ring-sky-600 uppercase outline-none"
                required
              />
            </div>

            {/* Input 2: Secret Code & Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                  3-Digit Secret Code <span className="text-sky-700">*</span>
                </label>
                <input
                  type="password"
                  maxLength={3}
                  value={secret}
                  onChange={e => setSecret(e.target.value)}
                  placeholder="739"
                  className="w-full px-4 py-3 bg-amber-50/70 border border-amber-300 rounded-xl text-stone-900 font-mono text-xl font-extrabold tracking-widest focus:ring-2 focus:ring-sky-600 outline-none text-center"
                  required
                />
                <p className="text-2xs text-stone-500 mt-1">
                  Buyer provides verbally or inputs on keypad. Verified ONLY server-side.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                  Sale Amount (₦) <span className="text-sky-700">*</span>
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500 font-bold">
                    ₦
                  </span>
                  <input
                    type="number"
                    min="50"
                    step="50"
                    value={saleAmount}
                    onChange={e => setSaleAmount(e.target.value)}
                    placeholder="6000"
                    className="w-full pl-8 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 font-mono text-lg font-extrabold focus:ring-2 focus:ring-sky-600 outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Input 3: Channel Choice */}
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                Redemption Channel / Interface Mode
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel('POS_KEYPAD')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    channel === 'POS_KEYPAD'
                      ? 'bg-sky-700 text-white border-sky-800 shadow-xs'
                      : 'bg-stone-100 text-stone-800 border-stone-300 hover:bg-stone-200'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  POS Keypad
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('VERBAL_MERCHANT')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    channel === 'VERBAL_MERCHANT'
                      ? 'bg-sky-700 text-white border-sky-800 shadow-xs'
                      : 'bg-stone-100 text-stone-800 border-stone-300 hover:bg-stone-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Verbal Market
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('USSD_FEATURE_PHONE')}
                  className={`py-2 px-3 text-xs font-bold rounded-lg border flex items-center justify-center gap-1.5 transition ${
                    channel === 'USSD_FEATURE_PHONE'
                      ? 'bg-sky-700 text-white border-sky-800 shadow-xs'
                      : 'bg-stone-100 text-stone-800 border-stone-300 hover:bg-stone-200'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  USSD Feature Phone
                </button>
              </div>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-900 text-sm rounded-xl flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-rose-900">Security Check / Verification Failed</p>
                  <p className="text-xs text-rose-800 mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-sky-700 hover:bg-sky-800 text-white font-bold text-base rounded-xl transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  Atomic Server Verification in Progress...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Zap className="w-5 h-5 fill-current" />
                  Verify Secret & Redeem ₦{Number(saleAmount || 0).toLocaleString()}
                </span>
              )}
            </button>
          </form>

          {/* Atomic Redemption Result Banner */}
          {redemptionResult && (
            <div className="mt-6 p-5 bg-stone-50 border-2 border-sky-600 rounded-2xl shadow-md animate-fade-in space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2 text-sky-800 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5 text-sky-700" />
                  Atomic Redemption Completed!
                </div>
                <PartnerBadge type={currentMerchant?.partner_type || 'PalmPay'} terminalId={currentMerchant?.pos_terminal_id} size="sm" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-stone-200">
                <div>
                  <p className="text-2xs text-stone-500 font-semibold">AMOUNT DEDUCTED</p>
                  <p className="text-xl font-mono font-extrabold text-sky-700 mt-0.5">
                    ₦{redemptionResult.redemption.amount_spent.toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-2xs text-stone-500 font-semibold">VOUCHER REMAINING BAL</p>
                  <p className="text-xl font-mono font-extrabold text-amber-800 mt-0.5">
                    ₦{redemptionResult.voucher_remaining_balance.toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-2xs text-stone-500 font-semibold">MERCHANT PENDING BAL</p>
                  <p className="text-xl font-mono font-extrabold text-stone-900 mt-0.5">
                    ₦{redemptionResult.merchant_pending_balance.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Independent SMS Confirmation Proof */}
              <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-xl flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-bold text-sky-900 flex items-center gap-1.5">
                    Independent SMS Alert Delivered
                  </p>
                  <p className="text-sky-800 text-2xs mt-0.5">
                    Merchant phone <strong className="text-sky-950">{currentMerchant.phone}</strong> received independent SMS confirmation. Buyer screen is never sole proof of payment.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Merchant Pending Balance & Settlement Summary */}
        <div className="lg:col-span-5 space-y-6">
          {/* Merchant Account Card */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-sky-700" />
              Merchant POS Balance & Settlement Ledger
            </h3>

            {currentMerchant && (
              <div className="space-y-4">
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl">
                  <p className="text-xs text-amber-900 font-semibold">Current Pending Unsettled Balance</p>
                  <p className="text-3xl font-mono font-black text-amber-900 mt-1">
                    ₦{currentMerchant.pending_balance.toLocaleString()}
                  </p>
                  <p className="text-2xs text-amber-800 mt-1">
                    Settles automatically on daily batch cycle into {currentMerchant.bank_name} ({currentMerchant.account_number})
                  </p>
                </div>

                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex justify-between items-center text-xs">
                  <span className="text-stone-600">Historical Settled Funds:</span>
                  <span className="font-mono font-bold text-stone-900">
                    ₦{currentMerchant.total_settled.toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Recent Redemptions Table */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-bold text-stone-900 mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-700" />
              Recent Terminal Redemptions
            </h3>

            {recentRedemptions.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">No redemptions logged at this terminal yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {recentRedemptions.map(r => (
                  <div key={r.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-amber-800">{r.voucher_code_id}</span>
                      <span className="font-mono font-extrabold text-sky-700">
                        +₦{r.amount_spent.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-2xs text-stone-500">
                      <span>Channel: {r.channel}</span>
                      <span>{new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
