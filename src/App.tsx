import React, { useState, useEffect, useCallback } from 'react';
import { DatabaseState, Partner, Voucher, Redemption } from './types';
import { Header, ActiveTab } from './components/Header';
import { Footer } from './components/Footer';
import { AgentTerminal } from './components/AgentTerminal';
import { MerchantTerminal } from './components/MerchantTerminal';
import { BuyerTerminal } from './components/BuyerTerminal';
import { AdminDashboard } from './components/AdminDashboard';
import { SMSStreamView } from './components/SMSStreamView';
import { Radio, ShieldAlert } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('AGENT');
  const [dbState, setDbState] = useState<DatabaseState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchDatabase = useCallback(async () => {
    setIsLoading(true);
    setGlobalError(null);
    try {
      const res = await fetch('/api/database');
      if (!res.ok) throw new Error('Failed to load database state');
      const data = await res.json();
      setDbState(data);
    } catch (err: any) {
      setGlobalError(err.message || 'Error connecting to ShadowCash backend server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDatabase();
  }, [fetchDatabase]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // API Call Handlers
  const handleIssueVoucher = async (agentId: string, buyerPhone: string, amount: number) => {
    const res = await fetch('/api/edge/issue-voucher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: agentId, buyer_phone: buyerPhone, amount }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`Voucher ${data.voucher.voucher_code_id} Issued! SMS sent to ${buyerPhone}.`);
      await fetchDatabase();
    }
    return data;
  };

  const handleRedeemVoucher = async (
    voucherCodeId: string,
    secret: string,
    amount: number,
    merchantId: string,
    channel: 'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE'
  ) => {
    const res = await fetch('/api/edge/verify-redemption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voucher_code_id: voucherCodeId,
        secret,
        amount,
        merchant_id: merchantId,
        channel,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`Redemption Confirmed! ₦${amount.toLocaleString()} credited to merchant. Independent SMS delivered.`);
      await fetchDatabase();
    }
    return data;
  };

  const handleQueryVoucher = async (code: string) => {
    const res = await fetch(`/api/vouchers/query/${code}`);
    return await res.json();
  };

  const handleRunSettlement = async () => {
    const res = await fetch('/api/edge/run-settlement', { method: 'POST' });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`Settlement Batch Processed! Total Settled: ₦${data.total_amount_settled?.toLocaleString()}`);
      await fetchDatabase();
    }
    return data;
  };

  const handleRegisterPartner = async (partnerData: any) => {
    const res = await fetch('/api/partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partnerData),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`POS Partner ${data.partner.name} Registered.`);
      await fetchDatabase();
    }
    return data;
  };

  const handleUnlockVoucher = async (voucherCodeId: string) => {
    const res = await fetch('/api/admin/unlock-voucher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucher_code_id: voucherCodeId }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(`Voucher ${voucherCodeId} Unlocked by ESGMC Admin.`);
      await fetchDatabase();
    }
    return data;
  };

  if (isLoading && !dbState) {
    return (
      <div className="min-h-screen bg-[#F7F6F0] text-stone-900 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold text-stone-800">Initializing ShadowCash Delta Market Rail...</h2>
        <p className="text-xs text-stone-600 mt-1">Connecting to Supabase Atomic Edge Verification Engine...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F0] text-stone-900 flex flex-col font-sans selection:bg-sky-600 selection:text-white">
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-sky-800 text-white px-4 py-3 rounded-xl font-bold text-xs shadow-xl border border-sky-600 flex items-center gap-2 animate-bounce">
          <Radio className="w-4 h-4 text-sky-200 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main App Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        smsCount={dbState?.sms_notifications.length || 0}
        onRefresh={fetchDatabase}
        isLoading={isLoading}
      />

      {/* Error Fallback Banner */}
      {globalError && (
        <div className="max-w-7xl mx-auto px-4 mt-4 w-full">
          <div className="p-4 bg-rose-950/80 border border-rose-800 rounded-xl text-xs text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{globalError}</span>
          </div>
        </div>
      )}

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        {dbState && (
          <>
            {activeTab === 'AGENT' && (
              <AgentTerminal
                partners={dbState.partners}
                recentVouchers={dbState.vouchers}
                onIssueVoucher={handleIssueVoucher}
              />
            )}

            {activeTab === 'MERCHANT' && (
              <MerchantTerminal
                partners={dbState.partners}
                recentRedemptions={dbState.redemptions}
                onRedeemVoucher={handleRedeemVoucher}
              />
            )}

            {activeTab === 'BUYER' && (
              <BuyerTerminal
                vouchers={dbState.vouchers}
                smsNotifications={dbState.sms_notifications}
                onQueryVoucher={handleQueryVoucher}
              />
            )}

            {activeTab === 'ADMIN' && (
              <AdminDashboard
                dbState={dbState}
                onRunSettlement={handleRunSettlement}
                onRegisterPartner={handleRegisterPartner}
                onUnlockVoucher={handleUnlockVoucher}
                onRefresh={fetchDatabase}
              />
            )}

            {activeTab === 'SMS_STREAM' && (
              <SMSStreamView notifications={dbState.sms_notifications} />
            )}
          </>
        )}
      </main>

      {/* Mandatory Footer with Branding */}
      <Footer />
    </div>
  );
}
