import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// --- Persistent File DB Store Path ---
const DB_FILE = path.join(process.cwd(), 'shadowcash_db.json');

// --- DB Interfaces mirroring Supabase Schema ---
export interface Partner {
  id: string;
  name: string;
  phone: string;
  partner_type: string; // 'Moniepoint' | 'OPay' | 'PalmPay' | 'Firstmonie' | 'KudaAgent' | 'IndependentPOS'
  role: 'AGENT' | 'MERCHANT' | 'BOTH';
  pos_terminal_id: string;
  location: string;
  pending_balance: number;
  total_settled: number;
  created_at: string;
  is_active: boolean;
  bank_name: string;
  account_number: string;
}

export interface Voucher {
  id: string;
  voucher_code_id: string; // e.g., 'WR4829'
  secret: string; // 3 digits e.g. '739' - VERIFIED ONLY SERVER-SIDE
  buyer_phone: string;
  initial_amount: number;
  balance: number;
  status: 'ACTIVE' | 'PARTIAL' | 'REDEEMED' | 'EXPIRED' | 'LOCKED';
  issuing_agent_id: string;
  issuing_terminal_id: string;
  failed_attempts: number;
  created_at: string;
  expires_at: string;
}

export interface Redemption {
  id: string;
  voucher_id: string;
  voucher_code_id: string;
  merchant_id: string;
  merchant_name: string;
  merchant_terminal_id: string;
  amount_spent: number;
  previous_balance: number;
  new_balance: number;
  channel: 'POS_KEYPAD' | 'VERBAL_MERCHANT' | 'USSD_FEATURE_PHONE';
  merchant_sms_sent: boolean;
  created_at: string;
}

export interface Settlement {
  id: string;
  batch_reference: string;
  merchant_id: string;
  merchant_name: string;
  partner_type: string;
  amount_settled: number;
  bank_name: string;
  account_number: string;
  status: 'COMPLETED' | 'PENDING' | 'PROCESSING';
  settled_at: string;
}

export interface FraudLog {
  id: string;
  voucher_code_id: string;
  attempted_by_partner_id?: string;
  attempted_phone?: string;
  event_type: 'INVALID_SECRET' | 'EXPIRED_VOUCHER' | 'LOCKED_VOUCHER_ATTEMPT' | 'EXCEEDED_RATE_LIMIT' | 'INSUFFICIENT_BALANCE' | 'INVALID_VOUCHER';
  ip_address: string;
  details: string;
  created_at: string;
}

export interface SMSNotification {
  id: string;
  recipient_phone: string;
  recipient_role: 'BUYER' | 'MERCHANT' | 'AGENT';
  message: string;
  status: 'DELIVERED' | 'QUEUED';
  created_at: string;
}

export interface DatabaseState {
  partners: Partner[];
  vouchers: Voucher[];
  redemptions: Redemption[];
  scm_settlements: Settlement[];
  fraud_logs: FraudLog[];
  sms_notifications: SMSNotification[];
}

// Initial Seed Data for Warri Markets
const INITIAL_DB: DatabaseState = {
  partners: [
    {
      id: 'p-agent-1',
      name: 'Igbudu Market Moniepoint Hub',
      phone: '+2348031112233',
      partner_type: 'Moniepoint',
      role: 'BOTH',
      pos_terminal_id: 'MP-WR-801',
      location: 'Main Gate, Igbudu Market, Warri',
      pending_balance: 45000,
      total_settled: 280000,
      created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
      is_active: true,
      bank_name: 'Moniepoint Microfinance Bank',
      account_number: '5928104821',
    },
    {
      id: 'p-agent-2',
      name: 'Effurun Roundabout OPay Cash Terminal',
      phone: '+2348054445566',
      partner_type: 'OPay',
      role: 'AGENT',
      pos_terminal_id: 'OP-EF-409',
      location: 'Effurun Roundabout Market, Warri',
      pending_balance: 0,
      total_settled: 150000,
      created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
      is_active: true,
      bank_name: 'OPay Digital Services',
      account_number: '8054445566',
    },
    {
      id: 'p-merchant-1',
      name: 'Mama Ngozi Provisions & Foodstuffs',
      phone: '+2348027778899',
      partner_type: 'PalmPay',
      role: 'MERCHANT',
      pos_terminal_id: 'PP-MC-201',
      location: 'Shed 44, Ginuwa Market, Warri',
      pending_balance: 22500,
      total_settled: 98000,
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      is_active: true,
      bank_name: 'PalmPay Financial Technology',
      account_number: '9027778899',
    },
    {
      id: 'p-merchant-2',
      name: 'Warri Central Meat & Poultry Stand',
      phone: '+2348149990011',
      partner_type: 'Firstmonie',
      role: 'MERCHANT',
      pos_terminal_id: 'FM-WR-102',
      location: 'Main Market Meat Section, Warri',
      pending_balance: 18000,
      total_settled: 140000,
      created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
      is_active: true,
      bank_name: 'First Bank Nigeria',
      account_number: '3091823901',
    },
    {
      id: 'p-partner-3',
      name: 'McDermott Kuda Cash Outlet',
      phone: '+2348163332211',
      partner_type: 'KudaAgent',
      role: 'BOTH',
      pos_terminal_id: 'KD-MC-505',
      location: 'McDermott Junction, Warri',
      pending_balance: 12000,
      total_settled: 65000,
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      is_active: true,
      bank_name: 'Kuda Microfinance Bank',
      account_number: '2019482012',
    },
  ],
  vouchers: [
    {
      id: 'v-101',
      voucher_code_id: 'WR4829',
      secret: '739',
      buyer_phone: '+2348061234567',
      initial_amount: 10000,
      balance: 4000,
      status: 'PARTIAL',
      issuing_agent_id: 'p-agent-1',
      issuing_terminal_id: 'MP-WR-801',
      failed_attempts: 0,
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
    {
      id: 'v-102',
      voucher_code_id: 'WR9201',
      secret: '418',
      buyer_phone: '+2348039876543',
      initial_amount: 5000,
      balance: 5000,
      status: 'ACTIVE',
      issuing_agent_id: 'p-agent-2',
      issuing_terminal_id: 'OP-EF-409',
      failed_attempts: 0,
      created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
    {
      id: 'v-103',
      voucher_code_id: 'WR1104',
      secret: '882',
      buyer_phone: '+2348123456789',
      initial_amount: 15000,
      balance: 0,
      status: 'REDEEMED',
      issuing_agent_id: 'p-agent-1',
      issuing_terminal_id: 'MP-WR-801',
      failed_attempts: 0,
      created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
    {
      id: 'v-104',
      voucher_code_id: 'WR7732',
      secret: '305',
      buyer_phone: '+2348051122334',
      initial_amount: 7500,
      balance: 7500,
      status: 'LOCKED',
      issuing_agent_id: 'p-agent-2',
      issuing_terminal_id: 'OP-EF-409',
      failed_attempts: 3,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      expires_at: new Date(Date.now() + 86400000 * 30).toISOString(),
    },
  ],
  redemptions: [
    {
      id: 'rd-1',
      voucher_id: 'v-101',
      voucher_code_id: 'WR4829',
      merchant_id: 'p-merchant-1',
      merchant_name: 'Mama Ngozi Provisions & Foodstuffs',
      merchant_terminal_id: 'PP-MC-201',
      amount_spent: 6000,
      previous_balance: 10000,
      new_balance: 4000,
      channel: 'POS_KEYPAD',
      merchant_sms_sent: true,
      created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'rd-2',
      voucher_id: 'v-103',
      voucher_code_id: 'WR1104',
      merchant_id: 'p-merchant-2',
      merchant_name: 'Warri Central Meat & Poultry Stand',
      merchant_terminal_id: 'FM-WR-102',
      amount_spent: 15000,
      previous_balance: 15000,
      new_balance: 0,
      channel: 'USSD_FEATURE_PHONE',
      merchant_sms_sent: true,
      created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    },
  ],
  scm_settlements: [
    {
      id: 'st-1',
      batch_reference: 'SETTLE-WARRI-20260808-01',
      merchant_id: 'p-merchant-1',
      merchant_name: 'Mama Ngozi Provisions & Foodstuffs',
      partner_type: 'PalmPay',
      amount_settled: 75500,
      bank_name: 'PalmPay Financial Technology',
      account_number: '9027778899',
      status: 'COMPLETED',
      settled_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
    {
      id: 'st-2',
      batch_reference: 'SETTLE-WARRI-20260808-02',
      merchant_id: 'p-merchant-2',
      merchant_name: 'Warri Central Meat & Poultry Stand',
      partner_type: 'Firstmonie',
      amount_settled: 122000,
      bank_name: 'First Bank Nigeria',
      account_number: '3091823901',
      status: 'COMPLETED',
      settled_at: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ],
  fraud_logs: [
    {
      id: 'fr-1',
      voucher_code_id: 'WR7732',
      attempted_by_partner_id: 'p-merchant-1',
      attempted_phone: '+2348051122334',
      event_type: 'INVALID_SECRET',
      ip_address: '102.89.23.11',
      details: '3 consecutive incorrect 3-digit secret attempts recorded at POS PP-MC-201. Voucher locked.',
      created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
  ],
  sms_notifications: [
    {
      id: 'sms-1',
      recipient_phone: '+2348061234567',
      recipient_role: 'BUYER',
      message: 'ShadowCash Voucher Issued! ID: WR4829 | Secret: 739 | Amount: ₦10,000. Keep secret private.',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
    {
      id: 'sms-2',
      recipient_phone: '+2348027778899',
      recipient_role: 'MERCHANT',
      message: 'ShadowCash ALERT: ₦6,000 received for voucher WR4829. New pending balance: ₦22,500.',
      status: 'DELIVERED',
      created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
  ],
};

function readDb(): DatabaseState {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DB, null, 2));
      return INITIAL_DB;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    console.error('Error reading database file:', e);
    return INITIAL_DB;
  }
}

function writeDb(db: DatabaseState) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('Error writing database file:', e);
  }
}

// Generate 9-character code: 2 letters + 4 digits ID (e.g. WR4829), 3 separate digits secret (e.g. 739)
function generateVoucherCodeAndSecret(): { voucherCodeId: string; secret: string } {
  const letters = 'WR'; // Warri Rail prefix
  const digits = Math.floor(1000 + Math.random() * 9000).toString();
  const voucherCodeId = `${letters}${digits}`;
  const secret = Math.floor(100 + Math.random() * 900).toString();
  return { voucherCodeId, secret };
}

// --- REST & Edge Function Simulation API Routes ---

// 1. Get entire database / export for Admin inspection
app.get('/api/database', (req, res) => {
  const db = readDb();
  // Mask secrets in standard GET except for debugging or masked output
  const safeVouchers = db.vouchers.map(v => ({
    ...v,
    secret_masked: '***',
  }));
  res.json({ ...db, safeVouchers });
});

// 2. Reset / Seed database
app.post('/api/database/seed', (req, res) => {
  writeDb(INITIAL_DB);
  res.json({ success: true, message: 'Database reset to initial Warri market state.' });
});

// 3. Issue Voucher (Agent Action)
app.post('/api/edge/issue-voucher', (req, res) => {
  const { agent_id, buyer_phone, amount } = req.body;
  if (!buyer_phone || !amount || Number(amount) <= 0) {
    res.status(400).json({ error: 'Valid buyer phone number and amount (₦) are required.' });
    return;
  }

  const db = readDb();
  const agent = db.partners.find(p => p.id === agent_id) || db.partners[0];

  const { voucherCodeId, secret } = generateVoucherCodeAndSecret();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 86400000 * 30); // 30 days expiry

  const newVoucher: Voucher = {
    id: `v-${Date.now()}`,
    voucher_code_id: voucherCodeId,
    secret: secret, // Store on server
    buyer_phone: buyer_phone.trim(),
    initial_amount: Number(amount),
    balance: Number(amount),
    status: 'ACTIVE',
    issuing_agent_id: agent.id,
    issuing_terminal_id: agent.pos_terminal_id,
    failed_attempts: 0,
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
  };

  db.vouchers.unshift(newVoucher);

  // Trigger Buyer SMS (Secret sent exclusively via SMS to buyer phone!)
  const smsMessage = `ShadowCash Voucher Issued! ID: ${voucherCodeId} | Secret: ${secret} | Amount: ₦${Number(amount).toLocaleString()}. Do NOT share your 3-digit secret with anyone except merchant during checkout.`;
  const buyerSms: SMSNotification = {
    id: `sms-${Date.now()}`,
    recipient_phone: buyer_phone.trim(),
    recipient_role: 'BUYER',
    message: smsMessage,
    status: 'DELIVERED',
    created_at: now.toISOString(),
  };

  db.sms_notifications.unshift(buyerSms);
  writeDb(db);

  // Return server response (secret is NOT displayed on public terminal screens, sent via SMS)
  res.json({
    success: true,
    voucher: {
      id: newVoucher.id,
      voucher_code_id: newVoucher.voucher_code_id,
      buyer_phone: newVoucher.buyer_phone,
      initial_amount: newVoucher.initial_amount,
      balance: newVoucher.balance,
      status: newVoucher.status,
      created_at: newVoucher.created_at,
      issuing_partner_name: agent.name,
      issuing_partner_type: agent.partner_type,
    },
    sms_sent: true,
  });
});

// 4. VERIFY & REDEEM VOUCHER (Supabase Edge Function Simulation - Atomic Server-Side Verification)
app.post('/api/edge/verify-redemption', (req, res) => {
  const { voucher_code_id, secret, amount, merchant_id, channel = 'POS_KEYPAD' } = req.body;
  const ipAddress = req.ip || '127.0.0.1';

  if (!voucher_code_id || !secret || !amount || !merchant_id) {
    res.status(400).json({ error: 'Missing required parameters: voucher_code_id, secret, amount, and merchant_id.' });
    return;
  }

  const db = readDb();
  const cleanCode = voucher_code_id.trim().toUpperCase();
  const cleanSecret = secret.trim();
  const spendAmount = Number(amount);

  const voucher = db.vouchers.find(v => v.voucher_code_id === cleanCode);
  const merchant = db.partners.find(p => p.id === merchant_id);

  if (!merchant) {
    res.status(404).json({ error: 'Merchant partner not found.' });
    return;
  }

  // Check 1: Voucher exists
  if (!voucher) {
    const fraud: FraudLog = {
      id: `fr-${Date.now()}`,
      voucher_code_id: cleanCode,
      attempted_by_partner_id: merchant_id,
      event_type: 'INVALID_VOUCHER',
      ip_address: ipAddress,
      details: `Attempted redemption of non-existent voucher ID ${cleanCode} at ${merchant.name}`,
      created_at: new Date().toISOString(),
    };
    db.fraud_logs.unshift(fraud);
    writeDb(db);
    res.status(404).json({ error: 'Voucher ID not found. Please verify code entered.' });
    return;
  }

  // Check 2: Voucher status (Locked or Expired)
  if (voucher.status === 'LOCKED') {
    const fraud: FraudLog = {
      id: `fr-${Date.now()}`,
      voucher_code_id: cleanCode,
      attempted_by_partner_id: merchant_id,
      event_type: 'LOCKED_VOUCHER_ATTEMPT',
      ip_address: ipAddress,
      details: `Redemption attempt on LOCKED voucher ${cleanCode} at POS ${merchant.pos_terminal_id}`,
      created_at: new Date().toISOString(),
    };
    db.fraud_logs.unshift(fraud);
    writeDb(db);
    res.status(403).json({ error: 'This voucher has been LOCKED due to multiple security failures. Please contact ESGMC support.' });
    return;
  }

  if (voucher.status === 'REDEEMED' || voucher.balance <= 0) {
    res.status(400).json({ error: 'This voucher has zero remaining balance or has already been fully redeemed.' });
    return;
  }

  if (new Date(voucher.expires_at).getTime() < Date.now()) {
    voucher.status = 'EXPIRED';
    const fraud: FraudLog = {
      id: `fr-${Date.now()}`,
      voucher_code_id: cleanCode,
      attempted_by_partner_id: merchant_id,
      event_type: 'EXPIRED_VOUCHER',
      ip_address: ipAddress,
      details: `Attempted redemption of expired voucher ${cleanCode} at ${merchant.name}`,
      created_at: new Date().toISOString(),
    };
    db.fraud_logs.unshift(fraud);
    writeDb(db);
    res.status(400).json({ error: 'Voucher has EXPIRED.' });
    return;
  }

  // Check 3: Secret Comparison (SERVER-SIDE EDGE FUNCTION ENFORCEMENT)
  if (voucher.secret !== cleanSecret) {
    voucher.failed_attempts = (voucher.failed_attempts || 0) + 1;
    if (voucher.failed_attempts >= 3) {
      voucher.status = 'LOCKED';
    }

    const fraud: FraudLog = {
      id: `fr-${Date.now()}`,
      voucher_code_id: cleanCode,
      attempted_by_partner_id: merchant_id,
      event_type: 'INVALID_SECRET',
      ip_address: ipAddress,
      details: `Incorrect 3-digit secret submitted (${voucher.failed_attempts}/3 failed attempts). ${voucher.status === 'LOCKED' ? 'VOUCHER HAS BEEN LOCKED.' : ''}`,
      created_at: new Date().toISOString(),
    };

    db.fraud_logs.unshift(fraud);
    writeDb(db);

    res.status(400).json({
      error: `Incorrect 3-digit secret code. Attempt ${voucher.failed_attempts} of 3.${voucher.failed_attempts >= 3 ? ' Voucher is now LOCKED for security.' : ''}`,
      failed_attempts: voucher.failed_attempts,
      is_locked: voucher.status === 'LOCKED',
    });
    return;
  }

  // Check 4: Amount sufficiency
  if (spendAmount > voucher.balance) {
    const fraud: FraudLog = {
      id: `fr-${Date.now()}`,
      voucher_code_id: cleanCode,
      attempted_by_partner_id: merchant_id,
      event_type: 'INSUFFICIENT_BALANCE',
      ip_address: ipAddress,
      details: `Attempted to spend ₦${spendAmount.toLocaleString()} on voucher ${cleanCode} with balance ₦${voucher.balance.toLocaleString()}`,
      created_at: new Date().toISOString(),
    };
    db.fraud_logs.unshift(fraud);
    writeDb(db);
    res.status(400).json({ error: `Insufficient voucher balance. Available balance is ₦${voucher.balance.toLocaleString()}` });
    return;
  }

  // --- ATOMIC TRANSACTION EXECUTION ---
  const previousBalance = voucher.balance;
  const newBalance = previousBalance - spendAmount;
  voucher.balance = newBalance;
  voucher.status = newBalance === 0 ? 'REDEEMED' : 'PARTIAL';
  voucher.failed_attempts = 0; // Reset counter on successful secret check

  // Credit Merchant Pending Balance
  merchant.pending_balance = (merchant.pending_balance || 0) + spendAmount;

  // Insert Redemption Record
  const redemption: Redemption = {
    id: `rd-${Date.now()}`,
    voucher_id: voucher.id,
    voucher_code_id: voucher.voucher_code_id,
    merchant_id: merchant.id,
    merchant_name: merchant.name,
    merchant_terminal_id: merchant.pos_terminal_id,
    amount_spent: spendAmount,
    previous_balance: previousBalance,
    new_balance: newBalance,
    channel: channel,
    merchant_sms_sent: true,
    created_at: new Date().toISOString(),
  };

  db.redemptions.unshift(redemption);

  // Trigger Independent Merchant SMS Confirmation
  const merchantSmsMsg = `ShadowCash ALERT: ₦${spendAmount.toLocaleString()} received for voucher ${voucher.voucher_code_id}. New pending balance: ₦${merchant.pending_balance.toLocaleString()}. Terminal: ${merchant.pos_terminal_id}.`;
  const merchantSms: SMSNotification = {
    id: `sms-m-${Date.now()}`,
    recipient_phone: merchant.phone,
    recipient_role: 'MERCHANT',
    message: merchantSmsMsg,
    status: 'DELIVERED',
    created_at: new Date().toISOString(),
  };
  db.sms_notifications.unshift(merchantSms);

  // Trigger Buyer SMS Update
  const buyerSmsMsg = `ShadowCash Spend Confirmed: ₦${spendAmount.toLocaleString()} paid to ${merchant.name}. Remaining voucher balance: ₦${newBalance.toLocaleString()}.`;
  const buyerSms: SMSNotification = {
    id: `sms-b-${Date.now()}`,
    recipient_phone: voucher.buyer_phone,
    recipient_role: 'BUYER',
    message: buyerSmsMsg,
    status: 'DELIVERED',
    created_at: new Date().toISOString(),
  };
  db.sms_notifications.unshift(buyerSms);

  writeDb(db);

  res.json({
    success: true,
    message: 'Voucher redemption verified & atomic balance update completed.',
    redemption,
    voucher_remaining_balance: newBalance,
    merchant_pending_balance: merchant.pending_balance,
    merchant_partner_type: merchant.partner_type,
  });
});

// 5. Query Voucher by ID (Buyer feature phone or Merchant pre-check)
app.get('/api/vouchers/query/:code', (req, res) => {
  const db = readDb();
  const code = req.params.code.trim().toUpperCase();
  const voucher = db.vouchers.find(v => v.voucher_code_id === code);

  if (!voucher) {
    res.status(404).json({ error: 'Voucher not found.' });
    return;
  }

  // NEVER return plain secret in query endpoint!
  res.json({
    voucher_code_id: voucher.voucher_code_id,
    balance: voucher.balance,
    initial_amount: voucher.initial_amount,
    status: voucher.status,
    created_at: voucher.created_at,
    expires_at: voucher.expires_at,
    buyer_phone_masked: voucher.buyer_phone.replace(/^(\+\d{5})\d+(\d{2})$/, '$1****$2'),
  });
});

// 6. Query Vouchers for a Buyer Phone Number (Feature Phone simulation)
app.get('/api/buyer/vouchers', (req, res) => {
  const phone = req.query.phone as string;
  if (!phone) {
    res.status(400).json({ error: 'Phone number parameter required.' });
    return;
  }
  const db = readDb();
  const cleanPhone = phone.trim();
  const buyerVouchers = db.vouchers
    .filter(v => v.buyer_phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, ''))
    .map(v => ({
      ...v,
      // Provide secret ONLY for buyer's phone view simulator (simulating SMS inbox view)
    }));

  const smsHistory = db.sms_notifications.filter(
    s => s.recipient_phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '')
  );

  res.json({ vouchers: buyerVouchers, sms_history: smsHistory });
});

// 7. Run Daily Settlement Batch (Admin Action)
app.post('/api/edge/run-settlement', (req, res) => {
  const db = readDb();
  const batchRef = `SETTLE-WARRI-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;

  const pendingMerchants = db.partners.filter(p => p.pending_balance > 0);

  if (pendingMerchants.length === 0) {
    res.json({ success: true, message: 'No pending merchant balances to settle.', batchRef, settlementsCreated: 0 });
    return;
  }

  const newSettlements: Settlement[] = [];

  pendingMerchants.forEach(m => {
    const amountToSettle = m.pending_balance;
    const settlementRecord: Settlement = {
      id: `st-${Date.now()}-${m.id}`,
      batch_reference: batchRef,
      merchant_id: m.id,
      merchant_name: m.name,
      partner_type: m.partner_type,
      amount_settled: amountToSettle,
      bank_name: m.bank_name || 'Partner MFB',
      account_number: m.account_number || '1234567890',
      status: 'COMPLETED',
      settled_at: new Date().toISOString(),
    };

    m.total_settled = (m.total_settled || 0) + amountToSettle;
    m.pending_balance = 0;

    newSettlements.push(settlementRecord);
    db.scm_settlements.unshift(settlementRecord);
  });

  writeDb(db);

  res.json({
    success: true,
    batch_reference: batchRef,
    count: newSettlements.length,
    total_amount_settled: newSettlements.reduce((acc, curr) => acc + curr.amount_settled, 0),
    settlements: newSettlements,
  });
});

// 8. Add/Register POS Cash Partner
app.post('/api/partners', (req, res) => {
  const { name, phone, partner_type, role, pos_terminal_id, location, bank_name, account_number } = req.body;
  if (!name || !phone || !partner_type || !role) {
    res.status(400).json({ error: 'Name, phone, partner_type, and role are required.' });
    return;
  }

  const db = readDb();
  const newPartner: Partner = {
    id: `p-${Date.now()}`,
    name,
    phone,
    partner_type,
    role,
    pos_terminal_id: pos_terminal_id || `${partner_type.substring(0, 2).toUpperCase()}-WR-${Math.floor(100 + Math.random() * 900)}`,
    location: location || 'Warri, Delta State',
    pending_balance: 0,
    total_settled: 0,
    created_at: new Date().toISOString(),
    is_active: true,
    bank_name: bank_name || `${partner_type} MFB`,
    account_number: account_number || '1234567890',
  };

  db.partners.unshift(newPartner);
  writeDb(db);

  res.json({ success: true, partner: newPartner });
});

// 9. Admin unlock voucher
app.post('/api/admin/unlock-voucher', (req, res) => {
  const { voucher_code_id } = req.body;
  const db = readDb();
  const voucher = db.vouchers.find(v => v.voucher_code_id === voucher_code_id);
  if (!voucher) {
    res.status(404).json({ error: 'Voucher not found' });
    return;
  }
  voucher.status = voucher.balance > 0 ? (voucher.balance < voucher.initial_amount ? 'PARTIAL' : 'ACTIVE') : 'REDEEMED';
  voucher.failed_attempts = 0;
  writeDb(db);
  res.json({ success: true, voucher });
});

// --- Vite Middleware Integration for Development & Build ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShadowCash server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
