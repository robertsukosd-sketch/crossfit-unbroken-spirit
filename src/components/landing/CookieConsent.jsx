import React, { useState, useEffect } from 'react';
import { X, Settings } from 'lucide-react';
import { useLanguage } from '../LanguageProvider';
import { Button } from '@/components/ui/button';

const translations = {
  ro: {
    title: 'Preferințe Cookie-uri',
    description: 'Utilizăm cookie-uri pentru a îmbunătăți experiența dumneavoastră. Vă rugăm să selectați preferințele dumneavoastră.',
    essential: 'Cookie-uri Esențiale',
    essentialDesc: 'Necesare pentru funcționarea site-ului. Nu pot fi dezactivate.',
    analytics: 'Cookie-uri de Analiză',
    analyticsDesc: 'Ajută-ne să înțelegem cum utilizați site-ul.',
    marketing: 'Cookie-uri de Marketing',
    marketingDesc: 'Utilizate pentru publicități și conținut personalizat.',
    acceptAll: 'Accept Toate',
    rejectAll: 'Respinge Non-Esențiale',
    savePreferences: 'Salvează Preferințe',
    manage: 'Gestionează Preferințe',
    learnMore: 'Află mai multe',
    close: 'Închide',
    essentialDetails: 'Cookie-urile esențiale sunt critice pentru funcționarea de bază a site-ului. Ele permit autentificarea, securitatea sesiunilor și memorarea setărilor dvs. Fără acestea, anumite funcții ale site-ului nu vor funcționa corect.',
    analyticsDetails: 'Cookie-urile de analiză ne ajută să colectăm informații anonime despre modul în care utilizatorii interacționează cu site-ul nostru. Acestea ne permit să analizăm traficul, paginile populare și erorile pentru a îmbunătăți constant performanța și experiența utilizatorului.',
    marketingDetails: 'Cookie-urile de marketing sunt utilizate pentru a urmări comportamentul de navigare și pentru a afișa publicități relevante. Acestea pot fi partajate cu parteneri de advertising pentru a optimiza campaniile și pentru a vă arăta conținut personalizat pe alte site-uri.',
  },
  en: {
    title: 'Cookie Preferences',
    description: 'We use cookies to enhance your experience. Please select your preferences.',
    essential: 'Essential Cookies',
    essentialDesc: 'Required for website functionality. Cannot be disabled.',
    analytics: 'Analytics Cookies',
    analyticsDesc: 'Help us understand how you use the site.',
    marketing: 'Marketing Cookies',
    marketingDesc: 'Used for advertisements and personalized content.',
    acceptAll: 'Accept All',
    rejectAll: 'Reject Non-Essential',
    savePreferences: 'Save Preferences',
    manage: 'Manage Preferences',
    learnMore: 'Learn more',
    close: 'Close',
    essentialDetails: 'Essential cookies are critical for basic website functionality. They enable authentication, session security, and remember your settings. Without them, certain website features will not work properly.',
    analyticsDetails: 'Analytics cookies help us collect anonymous information about how users interact with our website. They allow us to analyze traffic, popular pages, and errors to continuously improve performance and user experience.',
    marketingDetails: 'Marketing cookies are used to track browsing behavior and display relevant advertisements. They may be shared with advertising partners to optimize campaigns and show you personalized content on other websites.',
  },
};

export default function CookieConsent() {
  const { language } = useLanguage();
  const t = translations[language] || translations.en;
  const [showBanner, setShowBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedCookie, setSelectedCookie] = useState(null);
  const [preferences, setPreferences] = useState({
    essential: true,
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    const savedPreferences = localStorage.getItem('cookiePreferences');
    const consentGiven = localStorage.getItem('cookieConsentGiven');

    if (savedPreferences) {
      setPreferences(JSON.parse(savedPreferences));
    }

    if (!consentGiven) {
      setShowBanner(true);
    } else if (savedPreferences) {
      try {
        const saved = JSON.parse(savedPreferences);
        sendConsentUpdate(saved);
        if (saved.analytics) loadAnalytics(saved);
      } catch {
        setShowBanner(true);
      }
    }
  }, []);

  const handleAcceptAll = () => {
    const allPreferences = {
      essential: true,
      analytics: true,
      marketing: true,
    };
    savePreferences(allPreferences);
  };

  const handleRejectAll = () => {
    const minimalPreferences = {
      essential: true,
      analytics: false,
      marketing: false,
    };
    savePreferences(minimalPreferences);
  };

  const handleSavePreferences = () => {
    savePreferences(preferences);
  };

  const savePreferences = (prefs) => {
    localStorage.setItem('cookiePreferences', JSON.stringify(prefs));
    localStorage.setItem('cookieConsentGiven', 'true');
    localStorage.setItem('cookieConsentDate', new Date().toISOString());
    setShowBanner(false);
    setShowSettings(false);

    // Report the choice through Consent Mode and start tags only when allowed
    sendConsentUpdate(prefs);
    if (prefs.analytics) {
      loadAnalytics(prefs);
    }
  };

  const GTM_ID = 'GTM-KHWQCCNL';

  const gtagPush = (...args) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(args);
  };

  const consentState = (prefs) => ({
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
  });

  const sendConsentUpdate = (prefs) => {
    gtagPush('consent', 'update', consentState(prefs));
  };

  const loadAnalytics = (prefs) => {
    if (document.querySelector(`script[data-gtm="${GTM_ID}"]`)) return;
    gtagPush('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtagPush('consent', 'update', consentState(prefs));
    gtagPush('js', new Date());
    const script = document.createElement('script');
    script.async = true;
    script.dataset.gtm = GTM_ID;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
  };

  const togglePreference = (key) => {
    if (key === 'essential') return; // Essential can't be disabled
    setPreferences((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  if (!showBanner) return null;

  return (
    <>
      {/* Cookie Banner */}
      <div className="fixed bottom-16 sm:bottom-0 left-0 right-0 z-[9999] bg-zinc-900 border-t border-zinc-800 p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          {!showSettings ? (
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-white font-bold mb-2">{t.title}</h3>
                <p className="text-gray-400 text-sm">{t.description}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSettings(true)}
                  className="text-blue-400 border-blue-400 hover:bg-blue-400/10"
                >
                  {t.manage}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRejectAll}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white border-zinc-700"
                >
                  {t.rejectAll}
                </Button>
                <Button
                  size="sm"
                  onClick={handleAcceptAll}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {t.acceptAll}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="text-white font-bold">{t.title}</h3>

              {/* Cookie Options */}
              <div className="space-y-3">
                {/* Essential */}
                <div className="flex items-start gap-3 p-3 bg-zinc-800/50 rounded-lg hover:bg-zinc-800 transition-colors">
                  <input
                    type="checkbox"
                    checked={preferences.essential}
                    disabled
                    className="w-4 h-4 mt-1 cursor-not-allowed"
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm">{t.essential}</p>
                    <p className="text-gray-400 text-xs">{t.essentialDesc}</p>
                  </div>
                  <button
                    onClick={() => setSelectedCookie('essential')}
                    className="text-blue-400 text-xs hover:text-blue-300 whitespace-nowrap ml-2"
                  >
                    {t.learnMore}
                  </button>
                </div>

                {/* Analytics */}
                <div className="flex items-start gap-3 p-3 bg-zinc-800/50 rounded-lg hover:bg-zinc-800 transition-colors">
                  <input
                    type="checkbox"
                    checked={preferences.analytics}
                    onChange={() => togglePreference('analytics')}
                    className="w-4 h-4 mt-1 cursor-pointer"
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm">{t.analytics}</p>
                    <p className="text-gray-400 text-xs">{t.analyticsDesc}</p>
                  </div>
                  <button
                    onClick={() => setSelectedCookie('analytics')}
                    className="text-blue-400 text-xs hover:text-blue-300 whitespace-nowrap ml-2"
                  >
                    {t.learnMore}
                  </button>
                </div>

                {/* Marketing */}
                <div className="flex items-start gap-3 p-3 bg-zinc-800/50 rounded-lg hover:bg-zinc-800 transition-colors">
                  <input
                    type="checkbox"
                    checked={preferences.marketing}
                    onChange={() => togglePreference('marketing')}
                    className="w-4 h-4 mt-1 cursor-pointer"
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold text-sm">{t.marketing}</p>
                    <p className="text-gray-400 text-xs">{t.marketingDesc}</p>
                  </div>
                  <button
                    onClick={() => setSelectedCookie('marketing')}
                    className="text-blue-400 text-xs hover:text-blue-300 whitespace-nowrap ml-2"
                  >
                    {t.learnMore}
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRejectAll}
                  className="bg-zinc-700 hover:bg-zinc-600 text-white border-zinc-700"
                >
                  {t.rejectAll}
                </Button>
                <Button
                  size="sm"
                  onClick={handleSavePreferences}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {t.savePreferences}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay */}
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-30" />

      {/* Cookie Details Modal */}
      {selectedCookie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSelectedCookie(null)} />
          <div className="bg-zinc-900 rounded-lg border border-zinc-800 p-6 max-w-md w-full relative">
            <button
              onClick={() => setSelectedCookie(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="text-white font-bold mb-4">
              {selectedCookie === 'essential' && t.essential}
              {selectedCookie === 'analytics' && t.analytics}
              {selectedCookie === 'marketing' && t.marketing}
            </h3>
            
            <p className="text-gray-400 text-sm leading-relaxed mb-6">
              {selectedCookie === 'essential' && t.essentialDetails}
              {selectedCookie === 'analytics' && t.analyticsDetails}
              {selectedCookie === 'marketing' && t.marketingDetails}
            </p>
            
            <button
              onClick={() => setSelectedCookie(null)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium transition-colors"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}