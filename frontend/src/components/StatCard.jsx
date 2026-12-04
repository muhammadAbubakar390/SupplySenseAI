import React from 'react';

export function StatCard({ label, value, subtitle, tone = 'emerald' }) {
  const toneClasses = {
    emerald: 'text-[#009966]',
    amber: 'text-amber-600',
    red: 'text-red-600',
    slate: 'text-slate-500',
  };

  return (
    <div className="rounded-2xl border border-[#EAE8DF] bg-white p-5 shadow-[0_1px_3px_rgba(13,22,51,0.03)]">
      <div className="text-[12.5px] font-medium text-slate-500">{label}</div>
      <div className="mt-2 text-[26px] font-bold tracking-tight text-[#0D1633] leading-none">{value}</div>
      {subtitle && (
        <div className={`mt-2.5 text-[11.5px] font-medium ${toneClasses[tone] || toneClasses.emerald}`}>
          {subtitle}
        </div>
      )}
    </div>
  );
}
