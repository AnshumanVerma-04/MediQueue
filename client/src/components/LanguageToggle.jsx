import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
      <Languages className="ml-1.5 h-3.5 w-3.5 text-teal-600" />
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded-lg px-2 py-1 transition-colors ${
          lang === 'en' ? 'bg-navy-700 text-white' : 'text-slate-600 hover:text-navy-900'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`rounded-lg px-2 py-1 transition-colors ${
          lang === 'hi' ? 'bg-navy-700 text-white' : 'text-slate-600 hover:text-navy-900'
        }`}
      >
        हिं
      </button>
    </div>
  );
}
