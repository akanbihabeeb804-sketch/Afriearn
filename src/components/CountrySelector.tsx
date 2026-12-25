import React from 'react';
import { Globe } from 'lucide-react';
import { COUNTRY_LIST } from '../utils/coreLogic';
import type { CountryCode } from '../types/afriearn';

interface CountrySelectorProps {
  value: CountryCode;
  onChange: (code: CountryCode) => void;
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function CountrySelector({ value, onChange, variant = 'light', compact = false }: CountrySelectorProps) {
  const isDark = variant === 'dark';
  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-2 min-h-[40px] text-xs font-medium cursor-pointer transition-colors shrink-0 max-w-full ${
        isDark
          ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
          : 'bg-white hover:bg-[#F7F9F5] text-[#132238] border border-[#132238]/12 shadow-sm shadow-[#132238]/5'
      }`}
    >
      <Globe className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#FFD400]' : 'text-[#00A651]'}`} />
      <select
        aria-label="Select country and currency"
        value={value}
        onChange={(e) => onChange(e.target.value as CountryCode)}
        className={`bg-transparent font-semibold text-base sm:text-xs focus:outline-none cursor-pointer pr-1 max-w-full ${
          isDark ? 'text-white [&>option]:text-[#132238]' : 'text-[#132238]'
        }`}
      >
        {COUNTRY_LIST.map((c) => (
          <option key={c.code} value={c.code}>
            {compact ? `${c.code} · ${c.currency}` : `${c.name} (${c.currency} ${c.symbol.trim()})`}
          </option>
        ))}
      </select>
    </label>
  );
}
