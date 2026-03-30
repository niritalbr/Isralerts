import { useLang } from '../i18n/LangContext';
import { Languages } from 'lucide-react';

export default function LangToggle() {
  const { lang, setLang } = useLang();

  return (
    <button
      onClick={() => setLang(lang === 'he' ? 'en' : 'he')}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/90 hover:bg-white rounded-lg shadow text-sm font-medium transition-colors"
      title={lang === 'he' ? 'Switch to English' : 'עבור לעברית'}
    >
      <Languages className="w-4 h-4" />
      {lang === 'he' ? 'EN' : 'עב'}
    </button>
  );
}
