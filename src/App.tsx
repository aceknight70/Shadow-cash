import React, { useState, useEffect, useCallback } from 'react';
import { DatabaseState, Partner, Voucher, Redemption, SMSNotification } from './types';
import { Header, ActiveTab } from './components/Header';
import { Footer } from './components/Footer';
import { AgentTerminal } from './components/AgentTerminal';
import { MerchantTerminal } from './components/MerchantTerminal';
import { BuyerTerminal } from './components/BuyerTerminal';
import { AdminDashboard } from './components/AdminDashboard';
import { SMSStreamView } from './components/SMSStreamView';
import { Radio } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'shadowcash_delta_db_v2';

const initialSeedDatabase: DatabaseState = {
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
      pending_balance: 12000,
      total_settled: 45000,
      created_at: new Date().toISOString(),
      is_active: true,
      bank_name: 'PalmPay MFB',
      account_number: 'Linked Account',
    },
  ],
  vouchers: [
    {
      id: 'WR4829',
      voucher_code_id: 'WR4829',
      buyer_phone: '+2348123456789',
      initial_amount: 10000,
      balance: 10000,
      secret: '739',
      status: 'ACTIVE',
      issuing_agent_id: '11111111-1111-1111-1111-111111111111',
      issuing_terminal_id: 'MP-DL-801',
      failed_attempts: 0,
      created_at: new Date(Date.now() - 3600000).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
    {
      id: 'DL5512',
      voucher_code_id: 'DL5512',
      buyer_phone: '+2348098765432',
      initial_amount: 5000,
      balance: 5000,
      secret: '123',
      status: 'ACTIVE',
      issuing_agent_id: '11111111-1111-1111-1111-111111111111',
      issuing_terminal_id: 'MP-DL-801',
      failed_attempts: 0,
      created_at: new Date(Date.now() - 7200000).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
  ],
  redemptions: [
    {
      id: 'red-101',
      voucher_id: 'WR4829',
      voucher_code_id: 'WR4829',
      merchant_id: '33333333-3333-3333-3333-333333333333',
      merchant_name: 'Ginuwa Market Merchant',
      merchant_terminal_id: 'POS-333333',
      amount_spent: 4000,
      previous_balance: 14000,
      new_balance: 10000,
      channel: 'POS_KEYPAD',
      merchant_sms_sent: true,
      created_at: new Date(Date.now() - 1800000).toISOString(),
    },
  ],
  scm_settlements: [
    {
      id: 'settle-1',
      batch_reference: 'SETTLE-DL-001',
      merchant_id: '33333333-3333-3333-3333-333333333333',
      merchant_name: 'Ginuwa Market Merchant',
      partner_type: 'PalmPay',
      amount_settled: 45000,
      bank_name: 'PalmPay MFB',
      account_number: 'Linked Account',
      status: 'COMPLETED',
      settled_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  fraud_logs: [],
  sms_notifications: [
    {
      id: 'sms-1',
      recipient_phone: '+2348123456789',
      recipient_role: 'BUYER',
      message: 'ShadowCash Alert: Voucher WR4829 issued for ₦10,000. Secret PIN: 739. Keep safe for redemption.',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      status: 'DELIVERED',
    },
  ],
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('AGENT');
  const [dbState, setDbState] = useState<DatabaseState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load state from localStorage on startup
  const fetchDatabase = useCallback(() => {
    setIsLoading(true);
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setDbState(parsed);
      } else {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initialSeedDatabase));
        setDbState(initialSeedDatabase);
      }
    } catch (e) {
      console.warn('LocalStorage error, using seed database:', e);
      setDbState(initialSeedDatabase);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDatabase();
  }, [fetchDatabase]);

  // Save database state helper
  const saveState = (newState: DatabaseState) => {
    setDbState(newState);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newState));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // API Call Handlers operating on Local Storage
  const handleIssueVoucher = async (agentId: string, buyerPhone: string, amount: number) => {
    if (!dbState) return { success: false, error: 'Database not initialized' };

    const letters = 'DL';
    const digits = Math.floor(1000 + Math.random() * 9000).toString();
    const voucherId = `${letters}${digits}`;
    const secretPin = Math.floor(100 + Math.random() * 900).toString();
    const nowIso = new Date().toISOString();

    const newVoucher: Voucher = {
      id: voucherId,
      voucher_code_id: voucherId,
      buyer_phone: buyerPhone.trim(),
      initial_amount: Number(amount),
      balance: Number(amount),
      secret: secretPin,
      status: 'ACTIVE',
      issuing_agent_id: agentId,
      issuing_terminal_id: 'MP-DL-801',
      failed_attempts: 0,
      created_at: nowIso,
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    };

    const newSms: SMSNotification = {
      id: `sms-${Date.now()}`,
      recipient_phone: buyerPhone.trim(),
      recipient_role: 'BUYER',
      message: `ShadowCash Delta Rail: Voucher ${voucherId} issued for ₦${amount.toLocaleString()}. Secret PIN: ${secretPin}. Present code and PIN to merchant to redeem.`,
      created_at: nowIso,
      status: 'DELIVERED',
    };

    const updatedState: DatabaseState = {
      ...dbState,
      vouchers: [newVoucher, ...dbState.vouchers],
      sms_notifications: [newSms, ...dbState.sms_notifications],
    };

    saveState(updatedState);
    showToast(`Voucher ${voucherId} Issued! Secret PIN: ${secretPin} sent via SMS to ${buyerPhone}.`);

    return {
      success: true,
      voucher: newVoucher,
      secret: secretPin,
      sms_sent: true,
    };
  };

  const handleRedeemVoucher = async (
    voucherCodeId: string,
    secretInput: string,
    amount: number,
    merchantId: string,
    channel: 'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE'
  ) => {
    if (!dbState) return { success: false, error: 'Database not initialized' };

    const codeClean = voucherCodeId.trim().toUpperCase();
    const targetVoucher = dbState.vouchers.find(v => v.voucher_code_id.toUpperCase() === codeClean);

    if (!targetVoucher) {
      return { success: false, error: `Voucher '${codeClean}' not found. Check code ID.` };
    }

    if (targetVoucher.status === 'USED' || targetVoucher.balance <= 0) {
      return { success: false, error: `Voucher '${codeClean}' is already fully used.` };
    }

    if (targetVoucher.status === 'LOCKED') {
      return { success: false, error: `Voucher '${codeClean}' is locked due to security check. Contact ESGMC Admin.` };
    }

    // Verify secret PIN (support plain secret or standard 3-digit pin check)
    if (targetVoucher.secret && targetVoucher.secret.trim() !== secretInput.trim()) {
      return { success: false, error: `Invalid 3-digit secret PIN for voucher '${codeClean}'.` };
    }

    if (amount > targetVoucher.balance) {
      return { success: false, error: `Insufficient balance! Voucher current balance: ₦${targetVoucher.balance.toLocaleString()}.` };
    }

    const merchant = dbState.partners.find(p => p.id === merchantId);
    const merchantName = merchant ? merchant.name : 'Delta Market Merchant';
    const nowIso = new Date().toISOString();
    const newBalance = targetVoucher.balance - amount;
    const newStatus = newBalance === 0 ? 'USED' : 'PARTIAL';

    const newRedemption: Redemption = {
      id: `red-${Date.now()}`,
      voucher_id: targetVoucher.id,
      voucher_code_id: targetVoucher.voucher_code_id,
      merchant_id: merchantId,
      merchant_name: merchantName,
      merchant_terminal_id: merchant?.pos_terminal_id || 'POS-DELTA',
      amount_spent: amount,
      previous_balance: targetVoucher.balance,
      new_balance: newBalance,
      channel,
      merchant_sms_sent: true,
      created_at: nowIso,
    };

    const updatedVouchers = dbState.vouchers.map(v =>
      v.voucher_code_id.toUpperCase() === codeClean
        ? { ...v, balance: newBalance, status: newStatus as any }
        : v
    );

    const updatedPartners = dbState.partners.map(p =>
      p.id === merchantId
        ? { ...p, pending_balance: (p.pending_balance || 0) + amount }
        : p
    );

    const merchantSms: SMSNotification = {
      id: `sms-m-${Date.now()}`,
      recipient_phone: merchant?.phone || '+2348000000000',
      recipient_role: 'MERCHANT',
      message: `ShadowCash POS Credit: ₦${amount.toLocaleString()} received from voucher ${codeClean}. Remaining voucher balance: ₦${newBalance.toLocaleString()}.`,
      created_at: nowIso,
      status: 'DELIVERED',
    };

    const buyerSms: SMSNotification = {
      id: `sms-b-${Date.now()}`,
      recipient_phone: targetVoucher.buyer_phone,
      recipient_role: 'BUYER',
      message: `ShadowCash Alert: ₦${amount.toLocaleString()} spent at ${merchantName}. Voucher ${codeClean} remaining balance: ₦${newBalance.toLocaleString()}.`,
      created_at: nowIso,
      status: 'DELIVERED',
    };

    const updatedState: DatabaseState = {
      ...dbState,
      vouchers: updatedVouchers,
      partners: updatedPartners,
      redemptions: [newRedemption, ...dbState.redemptions],
      sms_notifications: [merchantSms, buyerSms, ...dbState.sms_notifications],
    };

    saveState(updatedState);
    showToast(`Redemption Confirmed! ₦${amount.toLocaleString()} credited to ${merchantName}.`);

    return {
      success: true,
      message: 'Redemption verified and balance updated successfully.',
      voucher_remaining_balance: newBalance,
    };
  };

  const handleQueryVoucher = async (code: string) => {
    if (!dbState) return { error: 'Database not loaded' };

    const codeClean = code.trim().toUpperCase();
    const found = dbState.vouchers.find(v => v.voucher_code_id.toUpperCase() === codeClean);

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
    return { error: `Voucher '${codeClean}' not found.` };
  };

  const handleRunSettlement = async () => {
    if (!dbState) return { success: false, total_amount_settled: 0 };

    let totalSettled = 0;
    const nowIso = new Date().toISOString();
    const newSettlements = [...dbState.scm_settlements];

    const updatedPartners = dbState.partners.map(p => {
      if (p.pending_balance && p.pending_balance > 0) {
        totalSettled += p.pending_balance;
        newSettlements.unshift({
          id: `settle-${Date.now()}-${p.id.slice(0, 4)}`,
          batch_reference: `SETTLE-DL-${Math.floor(100 + Math.random() * 900)}`,
          merchant_id: p.id,
          merchant_name: p.name,
          partner_type: p.partner_type,
          amount_settled: p.pending_balance,
          bank_name: p.bank_name || 'PalmPay MFB',
          account_number: p.account_number || 'Linked Account',
          status: 'COMPLETED',
          settled_at: nowIso,
        });
        return {
          ...p,
          total_settled: (p.total_settled || 0) + p.pending_balance,
          pending_balance: 0,
        };
      }
      return p;
    });

    const updatedState: DatabaseState = {
      ...dbState,
      partners: updatedPartners,
      scm_settlements: newSettlements,
    };

    saveState(updatedState);
    showToast(`Settlement Batch Completed! ₦${totalSettled.toLocaleString()} settled across merchants.`);

    return {
      success: true,
      total_amount_settled: totalSettled,
    };
  };

  const handleRegisterPartner = async (partnerData: any) => {
    if (!dbState) return { success: false };

    const newPartner: Partner = {
      id: `partner-${Date.now()}`,
      name: partnerData.name,
      phone: partnerData.phone,
      partner_type: partnerData.partner_type || 'Moniepoint',
      role: partnerData.role || 'AGENT',
      pos_terminal_id: partnerData.pos_terminal_id || `POS-${Math.floor(100000 + Math.random() * 900000)}`,
      location: partnerData.location || 'Delta State Market',
      pending_balance: 0,
      total_settled: 0,
      created_at: new Date().toISOString(),
      is_active: true,
      bank_name: partnerData.partner_type === 'Moniepoint' ? 'Moniepoint MFB' : 'PalmPay MFB',
      account_number: 'Linked Account',
    };

    const updatedState: DatabaseState = {
      ...dbState,
      partners: [...dbState.partners, newPartner],
    };

    saveState(updatedState);
    showToast(`POS Partner '${newPartner.name}' Registered Successfully.`);

    return {
      success: true,
      partner: newPartner,
    };
  };

  const handleUnlockVoucher = async (voucherCodeId: string) => {
    if (!dbState) return { success: false };

    const codeClean = voucherCodeId.trim().toUpperCase();
    const updatedVouchers = dbState.vouchers.map(v =>
      v.voucher_code_id.toUpperCase() === codeClean
        ? { ...v, status: 'ACTIVE' as const, failed_attempts: 0 }
        : v
    );

    const updatedState: DatabaseState = {
      ...dbState,
      vouchers: updatedVouchers,
    };

    saveState(updatedState);
    showToast(`Voucher ${codeClean} Unlocked by ESGMC Admin.`);

    return {
      success: true,
      message: `Voucher ${codeClean} unlocked.`,
    };
  };

  if (isLoading && !dbState) {
    return (
      <div className="min-h-screen bg-[#F7F6F0] text-stone-900 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-lg font-bold text-stone-800">Initializing ShadowCash Delta Market Rail...</h2>
        <p className="text-xs text-stone-600 mt-1">Loading Local Storage Station Engine...</p>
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
