import { Activity } from 'lucide-react';

export default function BrandLogo({ dark = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex ${iconBox} items-center justify-center bg-gradient-to-br from-navy-700 to-teal-600 text-white shadow-sm`}
      >
        <Activity className="h-5 w-5 stroke-[2.4]" />
      </div>
      <div className="leading-none">
        <span className={`${textSize} font-extrabold tracking-tight ${dark ? 'text-white' : 'text-navy-900'}`}>
          Medi<span className="text-teal-600">Queue</span>
        </span>
        <span className={`block text-[10px] font-semibold uppercase tracking-widest ${dark ? 'text-slate-300' : 'text-slate-400'}`}>
          Smart Care Flow
        </span>
      </div>
    </div>
  );
}
