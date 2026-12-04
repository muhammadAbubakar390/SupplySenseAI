import React from 'react';

export function SupplySenseCube({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top face */}
      <path d="M20 4L34 11.5L20 19L6 11.5L20 4Z" fill="#34D399" />
      {/* Left face */}
      <path d="M6 11.5L20 19V35L6 27.5V11.5Z" fill="#009966" />
      {/* Right face */}
      <path d="M34 11.5L20 19V35L34 27.5V11.5Z" fill="#047857" />
      {/* Circuit accent lines on right face matching prototype logo */}
      <path d="M24 22.5H29M24 26H27.5M29 22.5V20M27.5 26V28.5" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="29" cy="20" r="1.2" fill="#A7F3D0" />
      <circle cx="27.5" cy="28.5" r="1.2" fill="#A7F3D0" />
    </svg>
  );
}

export function BrandLockup({ dark = false }) {
  return (
    <div className="flex items-center gap-3">
      <SupplySenseCube size={34} />
      <div className="leading-tight">
        <div className="text-[16px] font-bold tracking-tight">
          <span className={dark ? 'text-white' : 'text-[#0D1633]'}>Supply</span>
          <span className="text-[#009966]">Sense</span>{' '}
          <span className={dark ? 'text-white' : 'text-[#0D1633]'}>AI</span>
        </div>
        <div
          className={`text-[9px] font-semibold tracking-[0.12em] uppercase ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          Intelligent Inventory
        </div>
      </div>
    </div>
  );
}
