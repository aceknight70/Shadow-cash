import React from 'react';
import { SMSNotification } from '../types';
import { MessageSquare, Smartphone, Store, Radio, ShieldCheck } from 'lucide-react';

interface SMSStreamViewProps {
  notifications: SMSNotification[];
}

export const SMSStreamView: React.FC<SMSStreamViewProps> = ({ notifications }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-sky-100 text-sky-800 rounded-lg border border-sky-200">
                <Radio className="w-5 h-5 animate-pulse text-sky-700" />
              </span>
              <h2 className="text-xl font-bold text-stone-900">Live SMS Network Broadcast Stream</h2>
            </div>
            <p className="text-sm text-stone-600">
              Monitors independent SMS notifications delivered to feature phones of buyers and merchants across Delta markets.
            </p>
          </div>

          <span className="bg-sky-50 text-sky-900 border border-sky-200 px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-sky-600 animate-ping" />
            Live Network SMS Gateway
          </span>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-xs">
        <h3 className="text-sm font-bold text-stone-900 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-sky-700" />
          Network SMS Log ({notifications.length} Messages Delivered)
        </h3>

        {notifications.length === 0 ? (
          <p className="text-xs text-stone-500 py-8 text-center font-medium">No SMS notifications sent yet.</p>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {notifications.map(sms => (
              <div
                key={sms.id}
                className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2 text-xs font-mono"
              >
                <div className="flex items-center justify-between text-2xs text-stone-600 border-b border-stone-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-2xs font-bold ${
                        sms.recipient_role === 'BUYER'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : sms.recipient_role === 'MERCHANT'
                          ? 'bg-sky-100 text-sky-900 border border-sky-300'
                          : 'bg-stone-200 text-stone-800'
                      }`}
                    >
                      {sms.recipient_role === 'BUYER' ? (
                        <span className="flex items-center gap-1">
                          <Smartphone className="w-3 h-3" /> BUYER SMS
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Store className="w-3 h-3" /> MERCHANT SMS
                        </span>
                      )}
                    </span>

                    <span className="text-stone-900 font-extrabold">{sms.recipient_phone}</span>
                  </div>

                  <span className="text-2xs text-stone-500 font-sans font-medium">
                    {new Date(sms.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>

                <p className="text-stone-900 leading-relaxed font-sans font-medium">{sms.message}</p>

                <div className="flex justify-between items-center text-2xs text-sky-800 pt-1 border-t border-stone-200 font-sans">
                  <span className="flex items-center gap-1 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-700" />
                    Status: DELIVERED (Telco Gateway)
                  </span>
                  <span className="text-stone-400">SMS-ID: {sms.id}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
