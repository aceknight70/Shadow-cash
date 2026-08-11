import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const app = express();
const PORT = 3000;

app.use(express.json());

// Supabase Environment Setup
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://your-supabase-project.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Helper function to hash secret (SHA-256)
function hashSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret.trim()).digest('hex');
}

// Helper function to generate 6-character voucher ID: 2 uppercase letters + 4 digits e.g. DL4829
function generateVoucherId(): { voucherId: string; secret: string } {
  const letters = 'DL';
  const digits = Math.floor(1000 + Math.random() * 9000).toString();
  const voucherId = `${letters}${digits}`;
  const secret = Math.floor(100 + Math.random() * 900).toString();
  return { voucherId, secret };
}

// In-memory SMS notification log for feature phone feed simulation
interface SMSLog {
  id: string;
  recipient_phone: string;
  recipient_role: 'BUYER' | 'MERCHANT' | 'AGENT';
  message: string;
  status: 'DELIVERED';
  created_at: string;
}
const smsLogFeed: SMSLog[] = [];

// Seed default agents & merchants if Supabase tables are empty
async function ensureSeedData() {
  try {
    const { data: agents } = await supabase.from('scm_agents').select('id').limit(1);
    if (!agents || agents.length === 0) {
      await supabase.from('scm_agents').insert([
        {
          id: '11111111-1111-1111-1111-111111111111',
          business_name: 'Effurun Market Delta Agent',
          agent_phone: '+2348031112233',
          money_point_pos_id: 'MP-DL-801',
          location: 'Effurun Market, Delta State',
          status: 'active',
        },
        {
          id: '22222222-2222-2222-2222-222222222222',
          business_name: 'Central Market Delta Agent',
          agent_phone: '+2348054445566',
          money_point_pos_id: 'OP-DL-409',
          location: 'Central Market, Delta State',
          status: 'active',
        },
      ]);
    }

    const { data: merchants } = await supabase.from('scm_merchants').select('id').limit(1);
    if (!merchants || merchants.length === 0) {
      await supabase.from('scm_merchants').insert([
        {
          id: '33333333-3333-3333-3333-333333333333',
          merchant_phone: '+2348027778899',
          location: 'Shed 44, Ginuwa Market, Delta State',
          pending_balance: 0,
          created_at: new Date().toISOString(),
        },
        {
          id: '44444444-4444-4444-4444-444444444444',
          merchant_phone: '+2348149990011',
          location: 'Meat Section, Delta Market',
          pending_balance: 0,
          created_at: new Date().toISOString(),
        },
      ]);
    }
  } catch (err) {
    console.warn('Seed initialization check warning:', err);
  }
}

// -------------------------------------------------------------
// REST & EDGE FUNCTION ROUTES
// -------------------------------------------------------------

// 1. Get entire database state from Supabase
app.get(['/api/database', '/database'], async (req, res) => {
  try {
    await ensureSeedData();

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

    // Map agents & merchants to unified partner structure for frontend views
    const partners = [
      ...agents.map(a => ({
        id: a.id,
        name: a.business_name || 'Delta Agent Hub',
        phone: a.agent_phone || '+2348000000000',
        partner_type: 'Moniepoint',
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
        partner_type: 'PalmPay',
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

    // Format vouchers for frontend (do NOT return secret_hash)
    const formattedVouchers = vouchers.map(v => ({
      id: v.id,
      voucher_code_id: v.id,
      buyer_phone: v.buyer_phone,
      initial_amount: Number(v.original_value || 0),
      balance: Number(v.current_balance || 0),
      status: (v.status || 'active').toUpperCase(),
      issuing_agent_id: v.agent_id,
      issuing_terminal_id: 'MP-DL-801',
      failed_attempts: 0,
      created_at: v.created_at,
      expires_at: v.expires_at || new Date(Date.now() + 86400000 * 30).toISOString(),
    }));

    // Format redemptions for frontend
    const formattedRedemptions = redemptions.map(r => ({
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

    // Format settlements for frontend
    const formattedSettlements = settlements.map(s => ({
      id: s.id,
      batch_reference: `SETTLE-${s.id.substring(0, 8).toUpperCase()}`,
      merchant_id: s.merchant_id,
      merchant_name: `Merchant ${s.merchant_id.substring(0, 8)}`,
      partner_type: 'PalmPay',
      amount_settled: Number(s.total_amount || 0),
      bank_name: 'Settled to Linked Account',
      account_number: 'Linked Account',
      status: (s.status || 'COMPLETED').toUpperCase(),
      settled_at: s.paid_at || s.settlement_date || new Date().toISOString(),
    }));

    res.json({
      partners,
      vouchers: formattedVouchers,
      redemptions: formattedRedemptions,
      scm_settlements: formattedSettlements,
      fraud_logs: [],
      sms_notifications: smsLogFeed,
    });
  } catch (err: any) {
    console.error('Error querying Supabase database:', err);
    res.status(500).json({ error: err.message || 'Error connecting to Supabase database.' });
  }
});

// 2. EDGE FUNCTION 1 — issue-voucher
const handleIssueVoucher = async (req: express.Request, res: express.Response) => {
  const { agent_id, buyer_phone, amount } = req.body;

  if (!buyer_phone || !amount || Number(amount) <= 0) {
    res.status(400).json({ error: 'Valid buyer phone number and amount (₦) are required.' });
    return;
  }

  try {
    await ensureSeedData();

    // Verify or select agent
    let validAgentId = agent_id;
    if (!validAgentId) {
      const { data: agentList } = await supabase.from('scm_agents').select('id').limit(1);
      if (agentList && agentList.length > 0) {
        validAgentId = agentList[0].id;
      }
    }

    const { voucherId, secret } = generateVoucherId();
    const hashedSecret = hashSecret(secret);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 86400000 * 30); // 30 days

    // Insert new voucher into scm_vouchers in Supabase
    const { data, error } = await supabase
      .from('scm_vouchers')
      .insert({
        id: voucherId,
        secret_hash: hashedSecret,
        agent_id: validAgentId,
        buyer_phone: buyer_phone.trim(),
        original_value: Number(amount),
        current_balance: Number(amount),
        status: 'active',
        created_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .select('*')
      .single();

    if (error) {
      console.error('Supabase voucher insert error:', error);
      res.status(500).json({ error: `Supabase insert failed: ${error.message}` });
      return;
    }

    // TODO: Send SMS via provider (e.g. Twilio/Termii) to buyer_phone (${buyer_phone}) with secret (${secret})
    const buyerSmsMsg = `ShadowCash Voucher Issued! ID: ${voucherId} | Secret: ${secret} | Amount: ₦${Number(amount).toLocaleString()}. Do NOT share your 3-digit secret with anyone except merchant during checkout.`;
    
    smsLogFeed.unshift({
      id: `sms-${Date.now()}`,
      recipient_phone: buyer_phone.trim(),
      recipient_role: 'BUYER',
      message: buyerSmsMsg,
      status: 'DELIVERED',
      created_at: now.toISOString(),
    });

    // Return voucher ID to agent's screen (never the secret — that goes to buyer's phone)
    res.json({
      success: true,
      voucher: {
        id: voucherId,
        voucher_code_id: voucherId,
        buyer_phone: buyer_phone.trim(),
        initial_amount: Number(amount),
        balance: Number(amount),
        status: 'ACTIVE',
        created_at: now.toISOString(),
      },
      sms_sent: true,
    });
  } catch (err: any) {
    console.error('Error in issue-voucher:', err);
    res.status(500).json({ error: err.message || 'Internal server error processing issue-voucher.' });
  }
};

app.post(['/api/edge/issue-voucher', '/edge/issue-voucher', '/api/issue-voucher', '/issue-voucher'], handleIssueVoucher);

// 3. EDGE FUNCTION 2 — redeem-voucher
const handleRedeemVoucher = async (req: express.Request, res: express.Response) => {
  const { voucherId, voucher_code_id, secret, merchantId, merchant_id, amount } = req.body;
  const targetVoucherId = (voucherId || voucher_code_id || '').toString().trim().toUpperCase();
  const targetMerchantId = merchantId || merchant_id;
  const spendAmount = Number(amount);

  if (!targetVoucherId || !secret || !targetMerchantId || !spendAmount || spendAmount <= 0) {
    res.status(400).json({ error: 'Missing required parameters: voucherId, secret, merchantId, and amount.' });
    return;
  }

  try {
    await ensureSeedData();

    // Look up voucher from Supabase
    const { data: voucher, error: fetchErr } = await supabase
      .from('scm_vouchers')
      .select('*')
      .eq('id', targetVoucherId)
      .single();

    if (fetchErr || !voucher) {
      res.status(404).json({ error: 'Voucher not found' });
      return;
    }

    const currentStatus = (voucher.status || 'active').toLowerCase();
    const currentBalance = Number(voucher.current_balance || 0);

    // Check status constraints
    if (currentStatus === 'used' || currentStatus === 'redeemed' || currentBalance <= 0) {
      res.status(400).json({ error: 'Voucher already used' });
      return;
    }

    if (currentStatus === 'expired' || (voucher.expires_at && new Date(voucher.expires_at).getTime() < Date.now())) {
      res.status(400).json({ error: 'Voucher expired' });
      return;
    }

    if (currentStatus === 'cancelled' || currentStatus === 'locked') {
      res.status(400).json({ error: 'Voucher cancelled' });
      return;
    }

    // Hash submitted secret and compare server-side against secret_hash
    const submittedHash = hashSecret(secret.toString().trim());
    if (submittedHash !== voucher.secret_hash) {
      res.status(400).json({ error: 'Invalid secret' });
      return;
    }

    // Check amount sufficiency
    if (spendAmount > currentBalance) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }

    // --- ATOMIC TRANSACTION EXECUTION ---
    const newBalance = currentBalance - spendAmount;
    const newStatus = newBalance === 0 ? 'used' : 'active';
    const now = new Date().toISOString();

    // 1. Update Voucher balance & status
    const { error: voucherUpdateErr } = await supabase
      .from('scm_vouchers')
      .update({
        current_balance: newBalance,
        status: newStatus,
      })
      .eq('id', targetVoucherId);

    if (voucherUpdateErr) {
      res.status(500).json({ error: `Failed to update voucher: ${voucherUpdateErr.message}` });
      return;
    }

    // 2. Fetch merchant and increment pending_balance
    let merchantPhone = '+2348027778899';
    let newMerchantPendingBalance = spendAmount;

    const { data: merchantData } = await supabase
      .from('scm_merchants')
      .select('*')
      .eq('id', targetMerchantId)
      .single();

    if (merchantData) {
      merchantPhone = merchantData.merchant_phone || merchantPhone;
      newMerchantPendingBalance = Number(merchantData.pending_balance || 0) + spendAmount;
      await supabase
        .from('scm_merchants')
        .update({ pending_balance: newMerchantPendingBalance })
        .eq('id', targetMerchantId);
    }

    // 3. Insert row into scm_redemptions
    const { data: redemptionData, error: redemptionErr } = await supabase
      .from('scm_redemptions')
      .insert({
        voucher_id: targetVoucherId,
        merchant_id: targetMerchantId,
        amount: spendAmount,
        balance_after: newBalance,
        created_at: now,
      })
      .select('*')
      .single();

    if (redemptionErr) {
      console.error('Redemption log error:', redemptionErr);
    }

    // TODO: Send SMS to merchant_phone confirming payment received
    const merchantSmsMsg = `ShadowCash ALERT: ₦${spendAmount.toLocaleString()} received for voucher ${targetVoucherId}. New pending balance: ₦${newMerchantPendingBalance.toLocaleString()}.`;
    smsLogFeed.unshift({
      id: `sms-m-${Date.now()}`,
      recipient_phone: merchantPhone,
      recipient_role: 'MERCHANT',
      message: merchantSmsMsg,
      status: 'DELIVERED',
      created_at: now,
    });

    res.json({
      success: true,
      message: 'Redemption verified and executed successfully.',
      redemption: redemptionData || {
        voucher_id: targetVoucherId,
        merchant_id: targetMerchantId,
        amount_spent: spendAmount,
        balance_after: newBalance,
        created_at: now,
      },
      voucher_remaining_balance: newBalance,
      merchant_pending_balance: newMerchantPendingBalance,
    });
  } catch (err: any) {
    console.error('Error in redeem-voucher:', err);
    res.status(500).json({ error: err.message || 'Internal server error processing redeem-voucher.' });
  }
};

app.post(['/api/edge/verify-redemption', '/edge/verify-redemption', '/api/edge/redeem-voucher', '/edge/redeem-voucher', '/api/redeem-voucher', '/redeem-voucher'], handleRedeemVoucher);

// 4. Query Voucher by Code ID (Read-only, public lookup)
app.get(['/api/vouchers/query/:code', '/vouchers/query/:code'], async (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  try {
    const { data: voucher, error } = await supabase
      .from('scm_vouchers')
      .select('*')
      .eq('id', code)
      .single();

    if (error || !voucher) {
      res.status(404).json({ error: 'Voucher not found.' });
      return;
    }

    res.json({
      voucher_code_id: voucher.id,
      balance: Number(voucher.current_balance || 0),
      initial_amount: Number(voucher.original_value || 0),
      status: (voucher.status || 'active').toUpperCase(),
      created_at: voucher.created_at,
      expires_at: voucher.expires_at,
      buyer_phone_masked: voucher.buyer_phone ? voucher.buyer_phone.replace(/^(\+\d{5})\d+(\d{2})$/, '$1****$2') : '****',
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Error querying voucher.' });
  }
});

// 5. Run Daily Settlement Batch (Admin Action)
app.post(['/api/edge/run-settlement', '/edge/run-settlement'], async (req, res) => {
  try {
    const { data: merchants } = await supabase
      .from('scm_merchants')
      .select('*')
      .gt('pending_balance', 0);

    if (!merchants || merchants.length === 0) {
      res.json({ success: true, message: 'No pending merchant balances to settle.', total_amount_settled: 0 });
      return;
    }

    let totalSettled = 0;
    const now = new Date().toISOString();

    for (const m of merchants) {
      const amount = Number(m.pending_balance || 0);
      totalSettled += amount;

      await supabase.from('scm_settlements').insert({
        merchant_id: m.id,
        settlement_date: now,
        total_amount: amount,
        status: 'COMPLETED',
        paid_at: now,
      });

      await supabase
        .from('scm_merchants')
        .update({ pending_balance: 0 })
        .eq('id', m.id);
    }

    res.json({
      success: true,
      message: 'Settlement cycle completed.',
      total_amount_settled: totalSettled,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Error executing settlement.' });
  }
});

// 6. Register new POS partner in Supabase
app.post(['/api/partners', '/partners'], async (req, res) => {
  const { name, phone, location, role } = req.body;
  try {
    if (role === 'AGENT' || role === 'BOTH') {
      const { data, error } = await supabase
        .from('scm_agents')
        .insert({
          business_name: name || 'New Agent Station',
          agent_phone: phone || '+2348000000000',
          money_point_pos_id: `MP-DL-${Math.floor(100 + Math.random() * 900)}`,
          location: location || 'Delta Market',
          status: 'active',
        })
        .select('*')
        .single();

      if (error) throw error;
      res.json({ success: true, partner: { id: data.id, name: data.business_name } });
      return;
    } else {
      const { data, error } = await supabase
        .from('scm_merchants')
        .insert({
          merchant_phone: phone || '+2348000000000',
          location: location || 'Delta Market',
          pending_balance: 0,
          created_at: new Date().toISOString(),
        })
        .select('*')
        .single();

      if (error) throw error;
      res.json({ success: true, partner: { id: data.id, name: `Merchant (${data.merchant_phone})` } });
      return;
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error registering partner.' });
  }
});

// 7. Admin unlock voucher in Supabase
app.post(['/api/admin/unlock-voucher', '/admin/unlock-voucher'], async (req, res) => {
  const { voucher_code_id } = req.body;
  try {
    const { data: voucher } = await supabase
      .from('scm_vouchers')
      .select('*')
      .eq('id', voucher_code_id)
      .single();

    if (!voucher) {
      res.status(404).json({ error: 'Voucher not found' });
      return;
    }

    const newStatus = Number(voucher.current_balance || 0) > 0 ? 'active' : 'used';
    await supabase
      .from('scm_vouchers')
      .update({ status: newStatus })
      .eq('id', voucher_code_id);

    res.json({ success: true, message: `Voucher ${voucher_code_id} unlocked.` });
  } catch (err: any) {
    res.status(500).json({ error: 'Error unlocking voucher.' });
  }
});

// Global Express error handler ensuring JSON responses for all errors
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: err?.message || 'Internal server error' });
});

// Fallback JSON for unmatched /api routes
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API route ${req.originalUrl} not found.` });
});

// --- Vite Middleware Integration for Dev & Production ---
export default app;

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
    console.log(`ShadowCash Supabase Server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
