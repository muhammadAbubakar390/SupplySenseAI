import React from 'react';
import { X } from 'lucide-react';

export function Modal({ open, title, subtitle, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0D1633]/45 backdrop-blur-xs" onClick={onClose} />
      <div
        className={`relative z-10 w-full ${maxWidth} rounded-2xl border border-[#EAE8DF] bg-white shadow-xl max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between border-b border-[#EAE8DF] px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-[#0D1633]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
