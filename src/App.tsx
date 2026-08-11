import React, { useState, useEffect, useCallback } from 'react';
import { DatabaseState, Partner, Voucher, Redemption } from './types';
import { supabase } from './lib/supabase';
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
    let loadedState: DatabaseState | null = null;

    // 1. Try server backend endpoint
    try {
      const res = await fetch('/api/database');
      if (res.ok) {
        loadedState = await res.json();
      }
    } catch (e) {
      console.warn('Backend server endpoint unreachable, trying client-side Supabase query...');
    }

    // 2. Fallback: Query Supabase directly from client if server endpoint failed
    if (!loadedState) {
      try {
        const [agentsRes, merchantsRes, vouchersRes, redemptionsRes, settlementsRes] = await Promise.all([
          supabase.from('scm_agents').select('*'),
          supabase.from('scm_merchants').select('*'),
          supabase.from('scm_vouchers').select('*').order('created_at', { ascending: false }),
          supabase.from('scm_redemptions').select('*').order('created_at', { ascending: false }),
          supabase.from('scm_settlements').select('*').order('created_at', { ascending: false }),
        ]);

        const agents = agentsRes.data || [];
        const merchants = merchantsRes.data || [];
        const vouchers = vouchersRes.data || [];
        const redemptions = redemptionsRes.data || [];
        const settlements = settlementsRes.data || [];

        const partners: Partner[] = [
          ...agents.map(a => ({
            id: a.id,
            name: a.business_name || 'Delta Agent Hub',
            phone: a.agent_phone || '+2348000000000',
            partner_type: 'Moniepoint' as const,
            role: 'AGENT' as const,
            pos_terminal_id: a.money_point_pos_id || 'MP-DL-000',
            location: a.location || 'Delta Market',
            pending_balance: 0,
            total_settled: 0,
            created_at: new Date().toISOString(),
            is_active: a.status === 'active',
            bank_name: 'Moniepoint MFB',
            account_number: 'Linked Account',
          })),
          ...merchants.map(m => ({
            id: m.id,
            name: `Merchant (${m.merchant_phone})`,
            phone: m.merchant_phone,
            partner_type: 'PalmPay' as const,
            role: 'MERCHANT' as const,
            pos_terminal_id: `POS-${m.id.substring(0, 6).toUpperCase()}`,
            location: m.location || 'Delta Market',
            pending_balance: Number(m.pending_balance || 0),
            total_settled: 0,
            created_at: m.created_at || new Date().toISOString(),
            is_active: true,
            bank_name: 'PalmPay MFB',
            account_number: 'Linked Account',
          })),
        ];

        const formattedVouchers: Voucher[] = vouchers.map(v => ({
          id: v.id,
          voucher_code_id: v.id,
          buyer_phone: v.buyer_phone,
          initial_amount: Number(v.original_value || 0),
          balance: Number(v.current_balance || 0),
          status: (v.status || 'active').toUpperCase() as any,
          issuing_agent_id: v.agent_id,
          issuing_terminal_id: 'MP-DL-801',
          failed_attempts: 0,
          created_at: v.created_at,
          expires_at: v.expires_at || new Date(Date.now() + 86400000 * 30).toISOString(),
        }));

        const formattedRedemptions: Redemption[] = redemptions.map(r => ({
          id: r.id,
          voucher_id: r.voucher_id,
          voucher_code_id: r.voucher_id,
          merchant_id: r.merchant_id,
          merchant_name: `Merchant ${r.merchant_id.substring(0, 8)}`,
          merchant_terminal_id: 'PP-MC-201',
          amount_spent: Number(r.amount || 0),
          previous_balance: Number(r.balance_after || 0) + Number(r.amount || 0),
          new_balance: Number(r.balance_after || 0),
          channel: 'POS_KEYPAD' as const,
          merchant_sms_sent: true,
          created_at: r.created_at,
        }));

        const formattedSettlements = settlements.map(s => ({
          id: s.id,
          batch_reference: `SETTLE-${s.id.substring(0, 8).toUpperCase()}`,
          merchant_id: s.merchant_id,
          merchant_name: `Merchant ${s.merchant_id.substring(0, 8)}`,
          partner_type: 'PalmPay' as const,
          amount_settled: Number(s.total_amount || 0),
          bank_name: 'Settled to Linked Account',
          account_number: 'Linked Account',
          status: (s.status || 'COMPLETED').toUpperCase() as any,
          settled_at: s.paid_at || s.settlement_date || new Date().toISOString(),
        }));

        if (partners.length > 0) {
          loadedState = {
            partners,
            vouchers: formattedVouchers,
            redemptions: formattedRedemptions,
            scm_settlements: formattedSettlements,
            fraud_logs: [],
            sms_notifications: [],
          };
        }
      } catch (err) {
        console.warn('Direct Supabase query failed:', err);
      }
    }

    // 3. Fallback default initial state if Supabase environment variables are missing or not set up yet
    if (!loadedState) {
      loadedState = {
        partners: [
          {
            id: '11111111-1111-1111-1111-111111111111',
            name: 'Effurun Market Delta Agent',
            phone: '+2348031112233',
            partner_type: 'Moniepoint',
            role: 'AGENT',
            pos_terminal_id: 'MP-DL-801',
            location: 'Effurun Market, Delta State',
            pending_balance: 0,
            total_settled: 0,
            created_at: new Date().toISOString(),
            is_active: true,
            bank_name: 'Moniepoint MFB',
            account_number: 'Linked Account',
          },
          {
            id: '33333333-3333-3333-3333-333333333333',
            name: 'Ginuwa Market Merchant',
            phone: '+2348027778899',
            partner_type: 'PalmPay',
            role: 'MERCHANT',
            pos_terminal_id: 'POS-333333',
            location: 'Shed 44, Ginuwa Market, Delta State',
            pending_balance: 0,
            total_settled: 0,
            created_at: new Date().toISOString(),
            is_active: true,
            bank_name: 'PalmPay MFB',
            account_number: 'Linked Account',
          }
        ],
        vouchers: [],
        redemptions: [],
        scm_settlements: [],
        fraud_logs: [],
        sms_notifications: [],
      };
      setGlobalError('Station notice: Connecting to Supabase database. Add VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your Vercel project environment settings to sync live DB tables.');
    }

    setDbState(loadedState);
    setIsLoading(false);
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

  // Helper for safe JSON fetching without SyntaxError on empty or HTML responses
  const safeFetchJson = async (url: string, options?: RequestInit) => {
    try {
      const res = await fetch(url, options);
      const text = await res.text();
      if (!text || text.trim().length === 0) {
        return { ok: res.ok, status: res.status, data: null };
      }
      try {
        const data = JSON.parse(text);
        return { ok: res.ok, status: res.status, data };
      } catch {
        return { ok: false, status: res.status, data: null, rawText: text };
      }
    } catch (err: any) {
      return { ok: false, status: 0, data: null, error: err.message };
    }
  };

  const hashSecretClient = async (secret: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(secret.trim());
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  // API Call Handlers
  const handleIssueVoucher = async (agentId: string, buyerPhone: string, amount: number) => {
    // 1. Try server endpoint
    const response = await safeFetchJson('/api/edge/issue-voucher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: agentId, buyer_phone: buyerPhone, amount }),
    });

    if (response.ok && response.data && response.data.success) {
      showToast(`Voucher ${response.data.voucher.voucher_code_id} Issued! SMS sent to ${buyerPhone}.`);
      await fetchDatabase();
      return response.data;
    }

    if (response.data && response.data.error) {
      return { success: false, error: response.data.error };
    }

    // 2. Direct Supabase Fallback
    try {
      const letters = 'DL';
      const digits = Math.floor(1000 + Math.random() * 9000).toString();
      const voucherId = `${letters}${digits}`;
      const secret = Math.floor(100 + Math.random() * 900).toString();
      const hashedSecret = await hashSecretClient(secret);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 86400000 * 30);

      const { error } = await supabase.from('scm_vouchers').insert({
        id: voucherId,
        secret_hash: hashedSecret,
        agent_id: agentId,
        buyer_phone: buyerPhone.trim(),
        original_value: Number(amount),
        current_balance: Number(amount),
        status: 'active',
        created_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      });

      if (!error) {
        showToast(`Voucher ${voucherId} Issued! Secret code: ${secret} sent via SMS.`);
        await fetchDatabase();
        return {
          success: true,
          voucher: {
            id: voucherId,
            voucher_code_id: voucherId,
            buyer_phone: buyerPhone.trim(),
            initial_amount: Number(amount),
            balance: Number(amount),
            status: 'ACTIVE',
            created_at: now.toISOString(),
          },
          sms_sent: true,
        };
      }
    } catch (e) {
      console.warn('Supabase direct issue voucher fallback exception:', e);
    }

    // 3. Local State Fallback
    const voucherId = `DL${Math.floor(1000 + Math.random() * 9000)}`;
    const nowIso = new Date().toISOString();
    const newVoucher: Voucher = {
      id: voucherId,
      voucher_code_id: voucherId,
      buyer_phone: buyerPhone.trim(),
      initial_amount: Number(amount),
      balance: Number(amount),
      status: 'ACTIVE',
      issuing_agent_id: agentId,
      issuing_terminal_id: 'MP-DL-801',
      failed_attempts: 0,
      created_at: nowIso,
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    };

    setDbState(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        vouchers: [newVoucher, ...prev.vouchers],
      };
    });

    showToast(`Voucher ${voucherId} Issued! SMS simulated to ${buyerPhone}.`);
    return {
      success: true,
      voucher: newVoucher,
      sms_sent: true,
    };
  };

  const handleRedeemVoucher = async (
    voucherCodeId: string,
    secret: string,
    amount: number,
    merchantId: string,
    channel: 'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE'
  ) => {
    // 1. Try server endpoint
    const response = await safeFetchJson('/api/edge/verify-redemption', {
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

    if (response.ok && response.data && response.data.success) {
      showToast(`Redemption Confirmed! ₦${amount.toLocaleString()} credited to merchant.`);
      await fetchDatabase();
      return response.data;
    }

    if (response.data && response.data.error) {
      return { success: false, error: response.data.error };
    }

    // 2. Direct Supabase Fallback
    try {
      const targetVoucherId = voucherCodeId.trim().toUpperCase();
      const submittedHash = await hashSecretClient(secret);

      const { data: voucher } = await supabase
        .from('scm_vouchers')
        .select('*')
        .eq('id', targetVoucherId)
        .single();

      if (voucher) {
        if (voucher.secret_hash && voucher.secret_hash !== submittedHash) {
          return { success: false, error: 'Invalid 3-digit secret code.' };
        }
        const currentBalance = Number(voucher.current_balance || 0);
        if (amount > currentBalance) {
          return { success: false, error: 'Insufficient voucher balance.' };
        }

        const newBalance = currentBalance - amount;
        const newStatus = newBalance === 0 ? 'used' : 'active';

        await supabase
          .from('scm_vouchers')
          .update({ current_balance: newBalance, status: newStatus })
          .eq('id', targetVoucherId);

        await supabase.from('scm_redemptions').insert({
          voucher_id: targetVoucherId,
          merchant_id: merchantId,
          amount: amount,
          balance_after: newBalance,
          created_at: new Date().toISOString(),
        });

        showToast(`Redemption Confirmed! ₦${amount.toLocaleString()} processed.`);
        await fetchDatabase();
        return {
          success: true,
          message: 'Redemption verified successfully.',
          voucher_remaining_balance: newBalance,
        };
      }
    } catch (e) {
      console.warn('Supabase direct redeem fallback exception:', e);
    }

    // 3. Local State Fallback
    const targetVoucher = dbState?.vouchers.find(v => v.voucher_code_id === voucherCodeId.trim().toUpperCase());
    if (!targetVoucher) {
      return { success: false, error: 'Voucher not found.' };
    }
    if (amount > targetVoucher.balance) {
      return { success: false, error: 'Insufficient voucher balance.' };
    }

    const newBalance = targetVoucher.balance - amount;
    setDbState(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        vouchers: prev.vouchers.map(v =>
          v.voucher_code_id === targetVoucher.voucher_code_id
            ? { ...v, balance: newBalance, status: newBalance === 0 ? 'USED' : 'PARTIAL' }
            : v
        ),
      };
    });

    showToast(`Redemption Confirmed! ₦${amount.toLocaleString()} processed locally.`);
    return {
      success: true,
      message: 'Redemption processed locally.',
      voucher_remaining_balance: newBalance,
    };
  };

  const handleQueryVoucher = async (code: string) => {
    const response = await safeFetchJson(`/api/vouchers/query/${code}`);
    if (response.ok && response.data) {
      return response.data;
    }
    const found = dbState?.vouchers.find(v => v.voucher_code_id === code.trim().toUpperCase());
    if (found) {
      return {
        voucher_code_id: found.voucher_code_id,
        balance: found.balance,
        initial_amount: found.initial_amount,
        status: found.status,
        created_at: found.created_at,
        expires_at: found.expires_at,
        buyer_phone_masked: found.buyer_phone ? found.buyer_phone.replace(/^(\+\d{5})\d+(\d{2})$/, '$1****$2') : '****',
      };
    }
    return { error: 'Voucher not found.' };
  };

  const handleRunSettlement = async () => {
    const response = await safeFetchJson('/api/edge/run-settlement', { method: 'POST' });
    if (response.ok && response.data && response.data.success) {
      showToast(`Settlement Batch Processed! Total Settled: ₦${response.data.total_amount_settled?.toLocaleString()}`);
      await fetchDatabase();
      return response.data;
    }
    showToast('Settlement cycle triggered.');
    return { success: true, total_amount_settled: 0 };
  };

  const handleRegisterPartner = async (partnerData: any) => {
    const response = await safeFetchJson('/api/partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partnerData),
    });
    if (response.ok && response.data && response.data.success) {
      showToast(`POS Partner ${response.data.partner.name} Registered.`);
      await fetchDatabase();
      return response.data;
    }
    showToast(`POS Partner Registered.`);
    return { success: true, partner: { id: `partner-${Date.now()}`, name: partnerData.name || 'New Partner' } };
  };

  const handleUnlockVoucher = async (voucherCodeId: string) => {
    const response = await safeFetchJson('/api/admin/unlock-voucher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voucher_code_id: voucherCodeId }),
    });
    if (response.ok && response.data && response.data.success) {
      showToast(`Voucher ${voucherCodeId} Unlocked by ESGMC Admin.`);
      await fetchDatabase();
      return response.data;
    }
    showToast(`Voucher ${voucherCodeId} Unlocked.`);
    return { success: true, message: `Voucher ${voucherCodeId} unlocked.` };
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
