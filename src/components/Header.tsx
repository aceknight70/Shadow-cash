import React from 'react';
import { Wallet, Store, Smartphone, Shield, MessageSquare, RefreshCw, Radio } from 'lucide-react';

export type ActiveTab = 'AGENT' | 'MERCHANT' | 'BUYER' | 'ADMIN' | 'SMS_STREAM';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  smsCount: number;
  onRefresh: () => void;
  isLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  smsCount,
  onRefresh,
  isLoading,
}) => {
  return (
    <header className="bg-sky-950 border-b border-sky-900 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white font-black text-xl shadow-md border border-sky-400/30">
            ₦
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">ShadowCash</h1>
              <span className="bg-sky-900 text-sky-200 text-2xs font-bold px-2 py-0.5 rounded-full border border-sky-700/80 flex items-center gap-1">
                <Radio className="w-2.5 h-2.5 animate-pulse text-sky-300" />
                Delta SDGs Market Rail
              </span>
            </div>
            <p className="text-xs text-sky-200/80">
              Smartphone-free voucher rail for cash buyers & POS Cash Partners
            </p>
          </div>
        </div>

        {/* View Switcher Controls */}
        <nav className="flex items-center gap-1 bg-sky-900/60 p-1 rounded-xl border border-sky-800/80 overflow-x-auto max-w-full">
          <button
            onClick={() => setActiveTab('AGENT')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'AGENT'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-100 hover:text-white hover:bg-sky-800/60'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Agent (Cash-In)
          </button>

          <button
            onClick={() => setActiveTab('MERCHANT')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'MERCHANT'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-100 hover:text-white hover:bg-sky-800/60'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Merchant (Redeem)
          </button>

          <button
            onClick={() => setActiveTab('BUYER')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'BUYER'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-100 hover:text-white hover:bg-sky-800/60'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Buyer (Phone / USSD)
          </button>

          <button
            onClick={() => setActiveTab('ADMIN')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'ADMIN'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-sky-100 hover:text-white hover:bg-sky-800/60'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            ESGMC Admin
          </button>

          <button
            onClick={() => setActiveTab('SMS_STREAM')}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap relative ${
              activeTab === 'SMS_STREAM'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-sky-100 hover:text-white hover:bg-sky-800/60'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            SMS Feed
            {smsCount > 0 && (
              <span className="bg-amber-400 text-stone-900 text-[10px] font-extrabold px-1.5 py-0.2 rounded-full ml-0.5">
                {smsCount}
              </span>
            )}
          </button>
        </nav>

        {/* Sync Status Refresh */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="hidden lg:flex items-center gap-1 text-xs text-sky-200 hover:text-white bg-sky-900 hover:bg-sky-800 px-2.5 py-1.5 rounded-lg border border-sky-700 transition font-medium"
          title="Refresh database state"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-300' : ''}`} />
          Sync State
        </button>
      </div>
    </header>
  );
};
