import React, { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { useLanguage } from '../LanguageProvider';
import { scrollToSection } from '../config';

export default function MobileFooterBar({ onBookSession }) {
  const { t } = useLanguage();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScheduleClick = () => {
    scrollToSection('schedule');
  };

  if (!isVisible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 lg:hidden bg-black/90 backdrop-blur-lg border-t border-zinc-800 px-4 py-3 flex items-center gap-3"
      style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
    >
      {/* Schedule */}
      <button
        type="button"
        onClick={handleScheduleClick}
        className="flex flex-col items-center gap-0.5 text-gray-400 hover:text-gray-200 transition-colors min-w-[52px] min-h-[44px] justify-center"
        aria-label={t("schedule")}
      >
        <Calendar className="w-5 h-5" />
        <span className="text-[10px] font-semibold">{t("schedule")}</span>
      </button>

      {/* Book a Free Session - Primary CTA */}
      <button
        type="button"
        onClick={onBookSession}
        className="flex-1 bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white font-black rounded-full py-3.5 text-base transition-all shadow-lg shadow-blue-500/50 scale-[1.02] active:scale-100"
      >
        {t("bookFreeClass")}
      </button>
    </div>
  );
}