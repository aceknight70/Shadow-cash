import React from 'react';
import { PartnerType } from '../types';
import { ShieldCheck, Cpu } from 'lucide-react';

interface PartnerBadgeProps {
  type: PartnerType;
  terminalId?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const PartnerBadge: React.FC<PartnerBadgeProps> = ({ type, terminalId, size = 'md' }) => {
  const getBadgeStyle = (partnerType: PartnerType) => {
    switch (partnerType) {
      case 'Moniepoint':
        return {
          bg: 'bg-blue-100 text-blue-900 border-blue-300',
          dot: 'bg-blue-600',
          label: 'Moniepoint POS',
        };
      case 'OPay':
        return {
          bg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
          dot: 'bg-emerald-600',
          label: 'OPay Cash Agent',
        };
      case 'PalmPay':
        return {
          bg: 'bg-purple-100 text-purple-900 border-purple-300',
          dot: 'bg-purple-600',
          label: 'PalmPay Rail',
        };
      case 'Firstmonie':
        return {
          bg: 'bg-amber-100 text-amber-950 border-amber-300',
          dot: 'bg-amber-600',
          label: 'Firstmonie POS',
        };
      case 'KudaAgent':
        return {
          bg: 'bg-violet-100 text-violet-950 border-violet-300',
          dot: 'bg-violet-600',
          label: 'Kuda Agent',
        };
      default:
        return {
          bg: 'bg-stone-100 text-stone-900 border-stone-300',
          dot: 'bg-stone-600',
          label: 'Independent POS',
        };
    }
  };

  const style = getBadgeStyle(type);
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3 py-1.5 text-sm gap-2',
  }[size];

  return (
    <div
      className={`inline-flex items-center font-medium rounded-md border shadow-xs ${style.bg} ${sizeClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${style.dot}`} />
      <span>{style.label}</span>
      {terminalId && (
        <span className="font-mono opacity-80 border-l border-current/20 pl-1.5 flex items-center gap-1">
          <Cpu className="w-3 h-3" />
          {terminalId}
        </span>
      )}
    </div>
  );
};
