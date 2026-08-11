import React from 'react';
import { ShieldCheck, Landmark, MapPin, Zap } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-stone-100 text-stone-600 border-t border-stone-200 mt-auto py-6 px-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
        {/* Core Branding Mandate */}
        <div>
          <p className="text-sm font-bold text-stone-900 tracking-wide">
            Designed by Frieda, SDG Innovator, mentored by ESGMC. Administered by Delta SDGs.
          </p>
          <p className="text-xs text-stone-500 mt-0.5 flex items-center justify-center md:justify-start gap-1 font-medium">
            <MapPin className="w-3.5 h-3.5 text-sky-700" />
            Delta Market Voucher Rail • Delta State, Nigeria • Offline Financial Inclusion
          </p>
        </div>

        {/* Security & Partner Network Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 text-2xs font-semibold text-stone-700">
          <span className="flex items-center gap-1.5 bg-white border border-stone-200 px-2.5 py-1 rounded-md shadow-2xs">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-700" />
            Supabase Edge Atomic Auth
          </span>
          <span className="flex items-center gap-1.5 bg-white border border-stone-200 px-2.5 py-1 rounded-md shadow-2xs">
            <Landmark className="w-3.5 h-3.5 text-stone-700" />
            POS Partner Rails (Moniepoint • OPay • PalmPay)
          </span>
          <span className="flex items-center gap-1.5 bg-white border border-stone-200 px-2.5 py-1 rounded-md shadow-2xs">
            <Zap className="w-3.5 h-3.5 text-amber-700" />
            SMS & USSD Rail (Feature Phone Compatible)
          </span>
        </div>
      </div>
    </footer>
  );
};
