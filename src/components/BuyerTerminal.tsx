import React, { useState } from 'react';
import { Voucher, SMSNotification } from '../types';
import { Smartphone, MessageSquare, PhoneCall, ShieldCheck, Check, Copy, Hash, Radio, HelpCircle } from 'lucide-react';

interface BuyerTerminalProps {
  vouchers: Voucher[];
  smsNotifications: SMSNotification[];
  onQueryVoucher: (code: string) => Promise<any>;
}

export const BuyerTerminal: React.FC<BuyerTerminalProps> = ({
  vouchers,
  smsNotifications,
  onQueryVoucher,
}) => {
  const [phone, setPhone] = useState<string>('+2348061234567');
  const [queriedCode, setQueriedCode] = useState<string>('');
  const [queryResult, setQueryResult] = useState<any | null>(null);
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [queryError, setQueryError] = useState<string | null>(null);

  // USSD Simulator State
  const [ussdStep, setUssdStep] = useState<number>(0); // 0 = Idle, 1 = Dialed *928#, 2 = Balance Check, 3 = Pay Merchant
  const [ussdInput, setUssdInput] = useState<string>('');
  const [ussdScreenText, setUssdScreenText] = useState<string>('');

  // Filter vouchers for selected buyer phone
  const buyerVouchers = vouchers.filter(
    v => v.buyer_phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
  );

  const buyerSMS = smsNotifications.filter(
    s => s.recipient_phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
  );

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queriedCode) return;
    setIsQuerying(true);
    setQueryError(null);
    setQueryResult(null);

    try {
      const res = await onQueryVoucher(queriedCode.trim());
      if (res.error) {
        setQueryError(res.error);
      } else {
        setQueryResult(res);
      }
    } catch (err: any) {
      setQueryError('Failed to query voucher.');
    } finally {
      setIsQuerying(false);
    }
  };

  // USSD Simulator Action
  const handleDialUssd = () => {
    setUssdStep(1);
    setUssdScreenText(`ShadowCash Delta Rail (*928#)\n1. Check Balance\n2. Pay Merchant\n3. Help / ESGMC Line\n\nReply with number:`);
  };

  const handleUssdSend = () => {
    if (ussdStep === 1) {
      if (ussdInput === '1') {
        setUssdStep(2);
        setUssdScreenText(`Enter 6-Char Voucher ID (e.g. WR4829):`);
      } else if (ussdInput === '2') {
        setUssdStep(3);
        setUssdScreenText(`Enter Voucher ID (e.g. WR4829) + Merchant Code + 3-Digit Secret:`);
      } else {
        setUssdScreenText(`ESGMC Delta Support Line: 0800-SHADOWCASH\nNo smartphone or internet required.`);
      }
    } else if (ussdStep === 2) {
      const found = vouchers.find(v => v.voucher_code_id === ussdInput.trim().toUpperCase());
      if (found) {
        setUssdScreenText(`Voucher ${found.voucher_code_id}\nRemaining Balance: ₦${found.balance.toLocaleString()}\nStatus: ${found.status}\nExpires: 30 days`);
      } else {
        setUssdScreenText(`Voucher ID ${ussdInput.toUpperCase()} not found. Check SMS message.`);
      }
    }
    setUssdInput('');
  };

  return (
    <div className="space-y-6">
      {/* Talk to Delta SDGs Support Section */}
      <div className="bg-gradient-to-r from-sky-900 to-blue-950 text-white rounded-2xl p-5 shadow-sm border border-sky-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-sky-800/90 text-sky-200 rounded-lg border border-sky-700">
                <HelpCircle className="w-5 h-5 text-amber-300" />
              </span>
              <h3 className="text-lg font-extrabold text-white">Talk to Delta SDGs</h3>
            </div>
            <p className="text-xs text-sky-100/90 leading-relaxed max-w-2xl font-medium">
              Delta SDGs stands behind every transaction on the ShadowCash market rail. If something goes wrong with a payment, voucher validation, or cash settlement, contact Delta SDGs support directly.
            </p>
          </div>
          <div className="bg-sky-950/80 border border-sky-700/80 rounded-xl p-3 text-center shrink-0">
            <p className="text-2xs text-sky-300 uppercase font-bold tracking-wider">Delta SDGs Support Helpline</p>
            <p className="text-base font-mono font-black text-amber-300 mt-0.5">0800-DELTA-SDGS</p>
            <p className="text-2xs text-sky-200/80 mt-0.5">+234 800 33582 7347 (Toll-Free)</p>
          </div>
        </div>
      </div>

      {/* Buyer Context Banner */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-amber-100 text-amber-900 rounded-lg border border-amber-200">
                <Smartphone className="w-5 h-5 text-amber-800" />
              </span>
              <h2 className="text-xl font-bold text-stone-900">Buyer Feature Phone & SMS Interface</h2>
            </div>
            <p className="text-sm text-stone-600">
              No smartphone, app download, or internet required. Market buyers receive vouchers via SMS or USSD on basic button phones.
            </p>
          </div>

          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex items-center gap-3">
            <div>
              <p className="text-2xs text-stone-500 font-semibold">Simulated Buyer Phone:</p>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="bg-white border border-stone-300 text-amber-900 font-mono text-sm font-extrabold rounded-lg px-2 py-1 outline-none mt-0.5"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Feature Phone Physical Screen Simulator */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4 border-b border-stone-200 pb-3">
            <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-amber-800" />
              SMS Inbox (Basic Feature Phone View)
            </h3>
            <span className="text-2xs bg-amber-100 text-amber-950 px-2 py-0.5 rounded border border-amber-300 font-mono font-bold">
              Offline Phone Mock
            </span>
          </div>

          <p className="text-xs text-stone-600 mb-4">
            Showing SMS messages delivered to phone <span className="font-mono text-amber-900 font-extrabold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">{phone}</span>:
          </p>

          {/* SMS Feed List */}
          {buyerSMS.length === 0 ? (
            <div className="p-6 bg-stone-50 rounded-2xl border border-stone-200 text-center">
              <Smartphone className="w-8 h-8 text-stone-400 mx-auto mb-2" />
              <p className="text-xs text-stone-600">No SMS messages found for phone {phone}.</p>
              <p className="text-2xs text-stone-500 mt-1">Issue a cash-in voucher from the Agent tab to trigger SMS delivery.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {buyerSMS.map(sms => (
                <div
                  key={sms.id}
                  className="p-4 bg-amber-50/80 border border-amber-300 rounded-xl relative shadow-xs font-mono text-xs text-stone-900"
                >
                  <div className="flex items-center justify-between border-b border-amber-200 pb-1.5 mb-2 text-2xs text-stone-600">
                    <span className="text-amber-900 font-extrabold flex items-center gap-1">
                      <Radio className="w-3 h-3 text-amber-700 animate-pulse" />
                      Sender: SHADOWCASH
                    </span>
                    <span className="font-sans font-semibold">{new Date(sms.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="leading-relaxed text-stone-900 font-semibold whitespace-pre-wrap">{sms.message}</p>
                </div>
              ))}
            </div>
          )}

          {/* Active Vouchers Card */}
          <div className="mt-6 pt-4 border-t border-stone-200">
            <h4 className="text-sm font-bold text-stone-900 mb-3">Vouchers Linked to Phone ({buyerVouchers.length})</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {buyerVouchers.map(v => (
                <div key={v.id} className="p-3 bg-stone-50 border border-stone-200 rounded-xl">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono font-bold text-amber-900 text-sm bg-amber-50 px-1.5 py-0.5 rounded border border-amber-300">{v.voucher_code_id}</span>
                    <span className="text-2xs bg-sky-100 text-sky-900 border border-sky-300 px-1.5 py-0.5 rounded font-bold">
                      {v.status}
                    </span>
                  </div>
                  <div className="mt-2 text-xs">
                    <p className="text-stone-500 text-2xs">Available Balance:</p>
                    <p className="text-base font-mono font-extrabold text-stone-900">₦{v.balance.toLocaleString()}</p>
                  </div>
                  {v.secret && (
                    <div className="mt-2 pt-2 border-t border-stone-200 flex justify-between items-center text-2xs">
                      <span className="text-stone-500 font-semibold">3-Digit Secret:</span>
                      <span className="font-mono font-black text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                        {v.secret}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: USSD Rail Simulator (*928#) & Verbal Code Checker */}
        <div className="lg:col-span-6 space-y-6">
          {/* USSD Rail Simulator */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4 border-b border-stone-200 pb-3">
              <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <PhoneCall className="w-5 h-5 text-sky-700" />
                USSD Rail Simulator (*928#)
              </h3>
              <span className="text-2xs bg-sky-100 text-sky-900 px-2 py-0.5 rounded border border-sky-300 font-mono font-bold">
                Telco Rail Prototype
              </span>
            </div>

            {/* Feature Phone Screen Display */}
            <div className="bg-sky-950 border-2 border-sky-800 rounded-2xl p-4 font-mono text-xs shadow-inner min-h-[160px] flex flex-col justify-between">
              <div className="flex items-center justify-between text-2xs text-sky-300 border-b border-sky-900 pb-1 mb-2">
                <span>DELTA TELCO MNO</span>
                <span>SIGNAL: 100%</span>
              </div>

              <div className="text-sky-200 font-bold whitespace-pre-line py-2">
                {ussdStep === 0
                  ? `ShadowCash Delta Rail\n\nPress 'Dial *928#' to start basic feature phone USSD menu.`
                  : ussdScreenText}
              </div>

              <div className="border-t border-sky-900 pt-1 text-2xs text-sky-400 text-right">
                Delta Local Node
              </div>
            </div>

            {/* USSD Controls */}
            <div className="mt-4 space-y-3">
              {ussdStep === 0 ? (
                <button
                  onClick={handleDialUssd}
                  className="w-full py-3 bg-sky-700 hover:bg-sky-800 text-white font-bold rounded-xl transition flex items-center justify-center gap-2 text-sm shadow-xs"
                >
                  <PhoneCall className="w-4 h-4" />
                  Dial *928# (Delta Market USSD)
                </button>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ussdInput}
                    onChange={e => setUssdInput(e.target.value)}
                    placeholder="Enter reply option..."
                    className="flex-1 bg-stone-50 border border-stone-300 rounded-xl px-3 py-2 text-stone-900 text-xs font-mono outline-none focus:ring-2 focus:ring-sky-600 font-bold"
                  />
                  <button
                    onClick={handleUssdSend}
                    className="px-4 py-2 bg-sky-700 text-white font-bold rounded-xl text-xs hover:bg-sky-800 transition"
                  >
                    Send
                  </button>
                  <button
                    onClick={() => setUssdStep(0)}
                    className="px-3 py-2 bg-stone-200 text-stone-800 font-bold rounded-xl text-xs hover:bg-stone-300 transition"
                  >
                    End
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Public Voucher Code Lookup (Verbal Check) */}
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-base font-bold text-stone-900 mb-2 flex items-center gap-2">
              <Hash className="w-5 h-5 text-amber-800" />
              Verbal Market Voucher Balance Lookup
            </h3>
            <p className="text-xs text-stone-600 mb-4">
              Market traders can check remaining voucher balance by Voucher Code ID without knowing the 3-digit secret.
            </p>

            <form onSubmit={handleQuery} className="flex gap-2">
              <input
                type="text"
                value={queriedCode}
                onChange={e => setQueriedCode(e.target.value.toUpperCase())}
                placeholder="e.g. WR4829"
                className="flex-1 bg-amber-50/80 border border-amber-300 rounded-xl px-4 py-2.5 text-amber-950 font-mono text-base font-extrabold uppercase outline-none focus:ring-2 focus:ring-amber-600"
              />
              <button
                type="submit"
                disabled={isQuerying}
                className="px-5 py-2.5 bg-amber-700 text-white font-bold rounded-xl text-xs hover:bg-amber-800 transition shadow-xs"
              >
                {isQuerying ? 'Checking...' : 'Check Balance'}
              </button>
            </form>

            {queryError && (
              <p className="text-xs text-rose-900 mt-3 p-2.5 bg-rose-50 rounded-lg border border-rose-200 font-medium">
                {queryError}
              </p>
            )}

            {queryResult && (
              <div className="mt-4 p-4 bg-stone-50 border border-amber-300 rounded-xl text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-stone-600 font-semibold">Voucher Code ID:</span>
                  <span className="font-mono font-black text-amber-900 text-sm bg-amber-100 px-2 py-0.5 rounded border border-amber-300">{queryResult.voucher_code_id}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-600 font-semibold">Current Balance:</span>
                  <span className="font-mono font-black text-stone-900 text-base">₦{queryResult.balance.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-600 font-semibold">Status:</span>
                  <span className="font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded border border-sky-300">{queryResult.status}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-stone-600 font-semibold">Buyer Phone Masked:</span>
                  <span className="font-mono text-stone-800 font-bold">{queryResult.buyer_phone_masked}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
