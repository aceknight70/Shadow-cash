import React, { useState } from 'react';
import { Partner, Voucher } from '../types';
import { PartnerBadge } from './PartnerBadge';
import { Wallet, Smartphone, Send, CheckCircle2, AlertCircle, Copy, Check, ArrowRight, ShieldCheck, History } from 'lucide-react';

interface AgentTerminalProps {
  partners: Partner[];
  recentVouchers: Voucher[];
  onIssueVoucher: (agentId: string, buyerPhone: string, amount: number) => Promise<any>;
}

export const AgentTerminal: React.FC<AgentTerminalProps> = ({
  partners,
  recentVouchers,
  onIssueVoucher,
}) => {
  // Filter partners that act as AGENT or BOTH
  const agents = partners.filter(p => p.role === 'AGENT' || p.role === 'BOTH');
  const [selectedAgentId, setSelectedAgentId] = useState<string>(agents[0]?.id || 'p-agent-1');
  const [buyerPhone, setBuyerPhone] = useState<string>('+2348061234567');
  const [amount, setAmount] = useState<string>('5000');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [issuedResult, setIssuedResult] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const currentAgent = partners.find(p => p.id === selectedAgentId) || agents[0];

  const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIssuedResult(null);

    const numAmount = Number(amount);
    if (!buyerPhone || buyerPhone.length < 10) {
      setErrorMessage('Please enter a valid phone number (e.g. +2348031234567 or 08031234567).');
      return;
    }
    if (!numAmount || numAmount <= 0) {
      setErrorMessage('Please enter a valid amount greater than ₦0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onIssueVoucher(selectedAgentId, buyerPhone, numAmount);
      if (res.success) {
        setIssuedResult(res);
      } else {
        setErrorMessage(res.error || 'Failed to issue voucher.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error communicating with server.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Context */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-sky-100 text-sky-800 rounded-lg border border-sky-200">
                <Wallet className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-stone-900">POS Cash Partner — Agent Cash-In Terminal</h2>
            </div>
            <p className="text-sm text-stone-600">
              Converts buyer physical cash into a spendable 9-character voucher code. Secret code is delivered directly to the buyer's phone via SMS.
            </p>
          </div>

          {/* Active Terminal Selector */}
          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 min-w-[280px]">
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Active POS Partner Station:
            </label>
            <select
              value={selectedAgentId}
              onChange={e => setSelectedAgentId(e.target.value)}
              className="w-full bg-white border border-stone-300 text-stone-900 text-sm rounded-lg p-2 font-medium focus:ring-2 focus:ring-sky-600 focus:outline-none"
            >
              {agents.map(ag => (
                <option key={ag.id} value={ag.id}>
                  {ag.name} ({ag.partner_type} - {ag.pos_terminal_id})
                </option>
              ))}
            </select>
            {currentAgent && (
              <div className="mt-2 flex items-center justify-between text-xs text-stone-600 border-t border-stone-200 pt-2">
                <span>Location: {currentAgent.location}</span>
                <PartnerBadge type={currentAgent.partner_type} terminalId={currentAgent.pos_terminal_id} size="sm" />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Cash-In Form */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
          <h3 className="text-lg font-bold text-stone-900 mb-4 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-600" />
            Issue Cash Voucher
          </h3>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Step 1: Buyer Phone Number */}
            <div>
              <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                Buyer Phone Number <span className="text-sky-700">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Smartphone className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={buyerPhone}
                  onChange={e => setBuyerPhone(e.target.value)}
                  placeholder="+2348031234567 or 08031234567"
                  className="w-full pl-11 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 font-mono text-base focus:ring-2 focus:ring-sky-600 focus:border-transparent outline-none font-bold"
                  required
                />
              </div>
              <p className="text-xs text-stone-500 mt-1">
                The 3-digit voucher secret will be sent to this phone number via SMS immediately.
              </p>
            </div>

            {/* Step 2: Voucher Amount */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-sm font-semibold text-stone-800">
                  Cash Collected Amount (₦) <span className="text-sky-700">*</span>
                </label>
                <span className="text-xs text-stone-500">Delta Market Denominations</span>
              </div>

              {/* Quick Select Chips */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                {quickAmounts.map(amt => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmount(amt.toString())}
                    className={`py-2 px-1 text-xs font-bold rounded-lg border transition ${
                      amount === amt.toString()
                        ? 'bg-sky-700 text-white border-sky-800 shadow-xs'
                        : 'bg-stone-100 text-stone-800 border-stone-200 hover:bg-stone-200'
                    }`}
                  >
                    ₦{amt.toLocaleString()}
                  </button>
                ))}
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-stone-500 font-bold">
                  ₦
                </div>
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder="Enter custom amount"
                  className="w-full pl-9 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 font-mono text-lg font-extrabold focus:ring-2 focus:ring-sky-600 focus:border-transparent outline-none"
                  required
                />
              </div>
            </div>

            {/* Error Display */}
            {errorMessage && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-900 text-sm rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Cash-In Issue Error</p>
                  <p className="text-xs text-rose-700 mt-0.5">{errorMessage}</p>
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
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating Voucher & Triggering SMS...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="w-5 h-5" />
                  Collect ₦{Number(amount || 0).toLocaleString()} Cash & Issue Voucher
                </span>
              )}
            </button>
          </form>

          {/* Issue Confirmation Modal / Card */}
          {issuedResult && (
            <div className="mt-6 p-5 bg-stone-50 border-2 border-sky-600 rounded-2xl animate-fade-in shadow-md">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-4">
                <div className="flex items-center gap-2 text-sky-800 font-bold text-base">
                  <CheckCircle2 className="w-5 h-5 text-sky-600" />
                  Voucher Issued Successfully
                </div>
                <PartnerBadge type={currentAgent?.partner_type || 'Moniepoint'} terminalId={currentAgent?.pos_terminal_id} size="sm" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-stone-200 mb-4">
                <div>
                  <p className="text-xs text-stone-500 font-semibold">VOUCHER CODE ID (9-Char Format)</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl font-mono font-black text-amber-800 tracking-wider bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-300">
                      {issuedResult.voucher.voucher_code_id}
                    </span>
                    <button
                      onClick={() => handleCopy(issuedResult.voucher.voucher_code_id)}
                      className="p-2 bg-stone-100 text-stone-700 hover:text-stone-900 rounded-lg text-xs flex items-center gap-1 border border-stone-300 font-medium"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-sky-700" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCode ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-2xs text-stone-500 mt-1">Share 6-character code verbally with buyer.</p>
                </div>

                <div>
                  <p className="text-xs text-stone-500 font-semibold">INITIAL AMOUNT</p>
                  <p className="text-2xl font-mono font-bold text-stone-900 mt-1">
                    ₦{issuedResult.voucher.initial_amount.toLocaleString()}
                  </p>
                  <p className="text-xs text-sky-700 font-bold mt-1">Status: ACTIVE</p>
                </div>
              </div>

              {/* Security Banner */}
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-900">Security Rule Enforced</p>
                  <p className="text-2xs text-amber-800 mt-0.5">
                    The 3-digit secret was sent directly to <strong className="text-amber-950">{issuedResult.voucher.buyer_phone}</strong> via SMS. As an agent, you do not see or record the secret.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Agent Activity & Recent Issuances */}
        <div className="lg:col-span-5 space-y-6">
          {/* Agent Station Stats */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <History className="w-4 h-4 text-sky-700" />
              Agent Daily Station Log
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between p-3 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-stone-600">Total Vouchers Issued Today:</span>
                <span className="font-mono font-bold text-stone-900">{recentVouchers.length}</span>
              </div>

              <div className="flex justify-between p-3 bg-stone-50 rounded-xl border border-stone-200">
                <span className="text-stone-600">Total Cash In Hand Collected:</span>
                <span className="font-mono font-extrabold text-sky-700 text-sm">
                  ₦{recentVouchers.reduce((sum, v) => sum + v.initial_amount, 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Issued Vouchers Log Table */}
          <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
            <h3 className="text-sm font-bold text-stone-900 mb-3">Recent Cash-In Vouchers</h3>
            
            {recentVouchers.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">No cash-in vouchers issued yet today.</p>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {recentVouchers.map(v => (
                  <div
                    key={v.id}
                    className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-800 text-sm">{v.voucher_code_id}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            v.status === 'ACTIVE'
                              ? 'bg-sky-100 text-sky-800 border border-sky-300'
                              : v.status === 'PARTIAL'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {v.status}
                        </span>
                      </div>
                      <p className="text-stone-500 text-2xs mt-1">
                        Buyer: {v.buyer_phone} • {new Date(v.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono font-bold text-stone-900">₦{v.initial_amount.toLocaleString()}</p>
                      <p className="text-2xs text-stone-500">Bal: ₦{v.balance.toLocaleString()}</p>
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
