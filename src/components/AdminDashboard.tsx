import React, { useState } from 'react';
import { DatabaseState, Partner, Voucher, Redemption, Settlement, FraudLog, SMSNotification } from '../types';
import { PartnerBadge } from './PartnerBadge';
import { Shield, Landmark, AlertTriangle, CheckCircle2, RefreshCw, Plus, Lock, Unlock, Download, Search, FileText, Cpu, ChevronRight, Filter } from 'lucide-react';

interface AdminDashboardProps {
  dbState: DatabaseState;
  onRunSettlement: () => Promise<any>;
  onRegisterPartner: (partnerData: any) => Promise<any>;
  onUnlockVoucher: (voucherCodeId: string) => Promise<any>;
  onRefresh: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  dbState,
  onRunSettlement,
  onRegisterPartner,
  onUnlockVoucher,
  onRefresh,
}) => {
  const [activeAdminTab, setActiveAdminTab] = useState<
    'VOUCHERS' | 'PARTNERS' | 'FRAUD_LOGS' | 'SETTLEMENTS' | 'DB_INSPECTOR'
  >('VOUCHERS');

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSettling, setIsSettling] = useState<boolean>(false);
  const [settlementResult, setSettlementResult] = useState<any | null>(null);

  // New Partner Modal State
  const [showAddPartnerModal, setShowAddPartnerModal] = useState<boolean>(false);
  const [partnerName, setPartnerName] = useState<string>('');
  const [partnerPhone, setPartnerPhone] = useState<string>('+2348039998877');
  const [partnerType, setPartnerType] = useState<any>('Moniepoint');
  const [partnerRole, setPartnerRole] = useState<any>('BOTH');
  const [posTerminalId, setPosTerminalId] = useState<string>('MP-WR-990');
  const [location, setLocation] = useState<string>('Effurun Market, Delta');
  const [bankName, setBankName] = useState<string>('Moniepoint MFB');
  const [accountNumber, setAccountNumber] = useState<string>('8039998877');

  const { partners, vouchers, redemptions, scm_settlements, fraud_logs, sms_notifications } = dbState;

  // Key Calculations
  const totalCashIn = vouchers.reduce((acc, v) => acc + v.initial_amount, 0);
  const totalRedeemed = redemptions.reduce((acc, r) => acc + r.amount_spent, 0);
  const totalPendingBalance = partners.reduce((acc, p) => acc + p.pending_balance, 0);
  const totalSettledFunds = scm_settlements.reduce((acc, s) => acc + s.amount_settled, 0);
  const lockedCount = vouchers.filter(v => v.status === 'LOCKED').length;

  // Filter Vouchers
  const filteredVouchers = vouchers.filter(v => {
    const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
    const matchesSearch =
      v.voucher_code_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.buyer_phone.includes(searchQuery);
    return matchesStatus && matchesSearch;
  });

  const handleRunSettlementClick = async () => {
    setIsSettling(true);
    setSettlementResult(null);
    try {
      const res = await onRunSettlement();
      setSettlementResult(res);
    } catch (err: any) {
      alert('Settlement failed: ' + err.message);
    } finally {
      setIsSettling(false);
    }
  };

  const handleAddPartnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName || !partnerPhone) return;

    try {
      await onRegisterPartner({
        name: partnerName,
        phone: partnerPhone,
        partner_type: partnerType,
        role: partnerRole,
        pos_terminal_id: posTerminalId,
        location,
        bank_name: bankName,
        account_number: accountNumber,
      });
      setShowAddPartnerModal(false);
      setPartnerName('');
    } catch (err: any) {
      alert('Error adding partner: ' + err.message);
    }
  };

  const handleUnlockClick = async (code: string) => {
    if (confirm(`Unlock voucher ${code}?`)) {
      await onUnlockVoucher(code);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Header */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-sky-100 text-sky-800 rounded-lg border border-sky-200">
                <Shield className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-stone-900">
                ESGMC Governance & Oversight Dashboard
              </h2>
            </div>
            <p className="text-sm text-stone-600">
              Oversight layer for Delta Market voucher rails, POS partner settlements, fraud detection, and audit logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRunSettlementClick}
              disabled={isSettling || totalPendingBalance === 0}
              className="px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 disabled:opacity-50"
            >
              <Landmark className="w-4 h-4" />
              {isSettling ? 'Processing Batch...' : `Run Daily Settlement (₦${totalPendingBalance.toLocaleString()})`}
            </button>

            <button
              onClick={() => setShowAddPartnerModal(true)}
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs rounded-xl border border-stone-300 transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 text-sky-700" />
              Add POS Partner
            </button>
          </div>
        </div>
      </div>

      {/* Top Financial Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-xs">
          <p className="text-2xs font-bold text-stone-500 uppercase tracking-wider">Total Cash-In Volume</p>
          <p className="text-2xl font-mono font-black text-stone-900 mt-1">₦{totalCashIn.toLocaleString()}</p>
          <p className="text-2xs text-stone-500 mt-1">{vouchers.length} Vouchers Issued</p>
        </div>

        <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-xs">
          <p className="text-2xs font-bold text-stone-500 uppercase tracking-wider">Total Redeemed Spent</p>
          <p className="text-2xl font-mono font-black text-sky-700 mt-1">₦{totalRedeemed.toLocaleString()}</p>
          <p className="text-2xs text-stone-500 mt-1">{redemptions.length} Redemptions</p>
        </div>

        <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-xs">
          <p className="text-2xs font-bold text-stone-500 uppercase tracking-wider">Pending Settlement</p>
          <p className="text-2xl font-mono font-black text-amber-800 mt-1">₦{totalPendingBalance.toLocaleString()}</p>
          <p className="text-2xs text-amber-700 font-semibold mt-1">Awaiting Daily Cycle Batch</p>
        </div>

        <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-xs">
          <p className="text-2xs font-bold text-stone-500 uppercase tracking-wider">Total Settled Funds</p>
          <p className="text-2xl font-mono font-black text-stone-900 mt-1">₦{totalSettledFunds.toLocaleString()}</p>
          <p className="text-2xs text-stone-500 mt-1">{scm_settlements.length} Settlement Batches</p>
        </div>

        <div className="bg-white border border-stone-200 p-4 rounded-xl shadow-xs col-span-2 lg:col-span-1">
          <p className="text-2xs font-bold text-stone-500 uppercase tracking-wider">Security Flags</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-mono font-black text-rose-600">{fraud_logs.length}</span>
            {lockedCount > 0 && (
              <span className="bg-rose-100 text-rose-900 text-2xs px-2 py-0.5 rounded border border-rose-300 font-bold">
                {lockedCount} Locked
              </span>
            )}
          </div>
          <p className="text-2xs text-stone-500 mt-1">{partners.length} POS Partners Active</p>
        </div>
      </div>

      {/* Settlement Batch Execution Confirmation Banner */}
      {settlementResult && (
        <div className="p-4 bg-sky-50 border border-sky-300 rounded-xl text-xs text-sky-950 flex items-start justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sky-900">Daily Settlement Cycle Executed</p>
              <p className="mt-0.5">
                Batch Ref: <strong className="font-mono text-stone-900">{settlementResult.batch_reference}</strong> • Settled{' '}
                <strong className="text-stone-900">₦{settlementResult.total_amount_settled?.toLocaleString()}</strong> across{' '}
                {settlementResult.count} merchants into <code className="text-amber-900 font-bold bg-amber-100 px-1 rounded">scm_settlements</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Admin Navigation Sub-Tabs */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setActiveAdminTab('VOUCHERS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeAdminTab === 'VOUCHERS' ? 'bg-sky-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              🎟️ Vouchers ({vouchers.length})
            </button>

            <button
              onClick={() => setActiveAdminTab('PARTNERS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeAdminTab === 'PARTNERS' ? 'bg-sky-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              🏢 POS Partners ({partners.length})
            </button>

            <button
              onClick={() => setActiveAdminTab('FRAUD_LOGS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeAdminTab === 'FRAUD_LOGS' ? 'bg-sky-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ⚠️ Fraud Flags ({fraud_logs.length})
            </button>

            <button
              onClick={() => setActiveAdminTab('SETTLEMENTS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeAdminTab === 'SETTLEMENTS' ? 'bg-sky-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              📜 Settlements ({scm_settlements.length})
            </button>

            <button
              onClick={() => setActiveAdminTab('DB_INSPECTOR')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeAdminTab === 'DB_INSPECTOR' ? 'bg-sky-700 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              🗄️ Database Inspector
            </button>
          </div>
        </div>

        {/* TAB 1: VOUCHERS DIRECTORY */}
        {activeAdminTab === 'VOUCHERS' && (
          <div className="space-y-4">
            {/* Search & Status Filters */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search Voucher ID or Phone..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 outline-none focus:ring-2 focus:ring-sky-600 font-medium"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto">
                {['ALL', 'ACTIVE', 'PARTIAL', 'REDEEMED', 'LOCKED', 'EXPIRED'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-2xs font-bold rounded-lg border transition ${
                      statusFilter === st
                        ? 'bg-sky-700 text-white border-sky-800'
                        : 'bg-stone-100 text-stone-700 border-stone-300 hover:bg-stone-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Vouchers Table */}
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs text-stone-900">
                <thead className="bg-stone-100 text-stone-600 text-2xs uppercase tracking-wider border-b border-stone-200 font-bold">
                  <tr>
                    <th className="p-3">Voucher Code ID</th>
                    <th className="p-3">Buyer Phone</th>
                    <th className="p-3">Initial Amount</th>
                    <th className="p-3">Remaining Balance</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Created</th>
                    <th className="p-3 text-right">ESGMC Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-mono">
                  {filteredVouchers.map(v => (
                    <tr key={v.id} className="hover:bg-stone-50">
                      <td className="p-3 font-extrabold text-amber-900">{v.voucher_code_id}</td>
                      <td className="p-3 font-sans font-medium text-stone-800">{v.buyer_phone}</td>
                      <td className="p-3 font-bold text-stone-700">₦{v.initial_amount.toLocaleString()}</td>
                      <td className="p-3 font-black text-stone-900">₦{v.balance.toLocaleString()}</td>
                      <td className="p-3 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded text-2xs font-bold ${
                            v.status === 'ACTIVE'
                              ? 'bg-sky-100 text-sky-900 border border-sky-300'
                              : v.status === 'PARTIAL'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : v.status === 'LOCKED'
                              ? 'bg-rose-100 text-rose-900 border border-rose-300 animate-pulse'
                              : 'bg-stone-200 text-stone-800'
                          }`}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="p-3 text-2xs text-stone-500 font-sans">
                        {new Date(v.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-right font-sans">
                        {v.status === 'LOCKED' ? (
                          <button
                            onClick={() => handleUnlockClick(v.voucher_code_id)}
                            className="px-2.5 py-1 bg-amber-700 text-white font-bold rounded text-2xs hover:bg-amber-800 flex items-center gap-1 ml-auto shadow-2xs"
                          >
                            <Unlock className="w-3 h-3" />
                            Unlock
                          </button>
                        ) : (
                          <span className="text-2xs text-stone-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: POS CASH PARTNERS DIRECTORY */}
        {activeAdminTab === 'PARTNERS' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {partners.map(p => (
                <div key={p.id} className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-stone-900 text-sm">{p.name}</h4>
                      <p className="text-2xs text-stone-500">{p.location}</p>
                    </div>
                    <PartnerBadge type={p.partner_type} terminalId={p.pos_terminal_id} size="sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-2xs bg-white p-2.5 rounded-lg border border-stone-200 font-mono">
                    <div>
                      <span className="text-stone-500 block font-semibold">Pending Unsettled:</span>
                      <span className="font-extrabold text-amber-800 text-xs">₦{p.pending_balance.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-stone-500 block font-semibold">Total Settled:</span>
                      <span className="font-extrabold text-sky-700 text-xs">₦{p.total_settled.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="text-2xs text-stone-500 flex justify-between border-t border-stone-200 pt-2 font-sans">
                    <span>Role: <strong className="text-stone-800 font-bold">{p.role}</strong></span>
                    <span>Bank: <strong className="text-stone-800 font-bold">{p.bank_name}</strong> ({p.account_number})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FRAUD & SECURITY AUDIT MONITOR */}
        {activeAdminTab === 'FRAUD_LOGS' && (
          <div className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">Real-time security logs capturing failed 3-digit secret attempts, rate-limits, and locked vouchers.</span>
            </div>

            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs text-stone-900">
                <thead className="bg-stone-100 text-stone-600 text-2xs uppercase tracking-wider border-b border-stone-200 font-bold">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Voucher Code ID</th>
                    <th className="p-3">Event Type</th>
                    <th className="p-3">IP Address</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-mono">
                  {fraud_logs.map(f => (
                    <tr key={f.id} className="hover:bg-stone-50">
                      <td className="p-3 text-2xs text-stone-500">{new Date(f.created_at).toLocaleString()}</td>
                      <td className="p-3 font-extrabold text-amber-900">{f.voucher_code_id}</td>
                      <td className="p-3 font-sans">
                        <span className="px-2 py-0.5 rounded text-2xs font-bold bg-rose-100 text-rose-900 border border-rose-300">
                          {f.event_type}
                        </span>
                      </td>
                      <td className="p-3 text-stone-600 font-medium">{f.ip_address}</td>
                      <td className="p-3 text-2xs text-stone-700 font-sans">{f.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: SCM SETTLEMENTS LEDGER */}
        {activeAdminTab === 'SETTLEMENTS' && (
          <div className="space-y-4">
            <div className="overflow-x-auto border border-stone-200 rounded-xl">
              <table className="w-full text-left text-xs text-stone-900">
                <thead className="bg-stone-100 text-stone-600 text-2xs uppercase tracking-wider border-b border-stone-200 font-bold">
                  <tr>
                    <th className="p-3">Batch Reference</th>
                    <th className="p-3">Merchant Name</th>
                    <th className="p-3">Partner Type</th>
                    <th className="p-3">Amount Settled</th>
                    <th className="p-3">Bank & Account</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Settled At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 font-mono">
                  {scm_settlements.map(s => (
                    <tr key={s.id} className="hover:bg-stone-50">
                      <td className="p-3 font-extrabold text-sky-800">{s.batch_reference}</td>
                      <td className="p-3 font-sans text-stone-900 font-bold">{s.merchant_name}</td>
                      <td className="p-3 font-sans">
                        <PartnerBadge type={s.partner_type} size="sm" />
                      </td>
                      <td className="p-3 font-black text-stone-900">₦{s.amount_settled.toLocaleString()}</td>
                      <td className="p-3 text-2xs text-stone-600 font-sans">
                        {s.bank_name} ({s.account_number})
                      </td>
                      <td className="p-3 font-sans">
                        <span className="px-2 py-0.5 rounded text-2xs font-bold bg-sky-100 text-sky-900 border border-sky-300">
                          {s.status}
                        </span>
                      </td>
                      <td className="p-3 text-2xs text-stone-500 font-sans">
                        {new Date(s.settled_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: RAW DATABASE SCHEMA INSPECTOR */}
        {activeAdminTab === 'DB_INSPECTOR' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-stone-50 border border-stone-200 rounded-xl">
              <div>
                <h4 className="font-bold text-stone-900 text-xs">Live Database Inspector</h4>
                <p className="text-2xs text-stone-500">Exact representation of all synchronized database tables.</p>
              </div>
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify(dbState, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `shadowcash_db_export_${Date.now()}.json`;
                  a.click();
                }}
                className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-lg border border-stone-300 flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Export DB JSON
              </button>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 max-h-[500px] overflow-y-auto font-mono text-xs text-sky-400">
              <pre>{JSON.stringify(dbState, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>

      {/* REGISTER NEW POS PARTNER MODAL */}
      {showAddPartnerModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Landmark className="w-5 h-5 text-sky-400" />
              Register New POS Cash Partner
            </h3>

            <form onSubmit={handleAddPartnerSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Partner / Business Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Delta Central OPay Agent"
                  value={partnerName}
                  onChange={e => setPartnerName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Partner Type</label>
                  <select
                    value={partnerType}
                    onChange={e => setPartnerType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none"
                  >
                    <option value="Moniepoint">Moniepoint</option>
                    <option value="OPay">OPay</option>
                    <option value="PalmPay">PalmPay</option>
                    <option value="Firstmonie">Firstmonie</option>
                    <option value="KudaAgent">KudaAgent</option>
                    <option value="IndependentPOS">Independent POS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Role</label>
                  <select
                    value={partnerRole}
                    onChange={e => setPartnerRole(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none"
                  >
                    <option value="AGENT">AGENT (Cash-In)</option>
                    <option value="MERCHANT">MERCHANT (Redeem)</option>
                    <option value="BOTH">BOTH (Cash-In & Redeem)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={partnerPhone}
                    onChange={e => setPartnerPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">POS Terminal ID</label>
                  <input
                    type="text"
                    required
                    value={posTerminalId}
                    onChange={e => setPosTerminalId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Location / Market Section</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddPartnerModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-bold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-500 text-slate-950 rounded-lg font-bold hover:bg-sky-400"
                >
                  Register Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
