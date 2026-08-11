export type PartnerType = 'Moniepoint' | 'OPay' | 'PalmPay' | 'Firstmonie' | 'KudaAgent' | 'IndependentPOS';
export type PartnerRole = 'AGENT' | 'MERCHANT' | 'BOTH';
export type VoucherStatus = 'ACTIVE' | 'PARTIAL' | 'REDEEMED' | 'EXPIRED' | 'LOCKED';

export interface Partner {
  id: string;
  name: string;
  phone: string;
  partner_type: PartnerType;
  role: PartnerRole;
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
  voucher_code_id: string; // 2 letters + 4 digits e.g. WR4829
  secret?: string; // Only present in SMS/buyer view
  buyer_phone: string;
  initial_amount: number;
  balance: number;
  status: VoucherStatus;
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
  partner_type: PartnerType;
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
