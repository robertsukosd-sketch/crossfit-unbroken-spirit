import React from 'react';
import { Button } from "@/components/ui/button";
import { ChevronDown } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLanguage } from '../LanguageProvider';
import { scrollToSection } from '../config';

export default function HeroSection({ onOpenFreeClass }) {
  const { t, language } = useLanguage();
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="hero" className="relative min-h-[100svh] flex items-center justify-center overflow-hidden">
      {/* Background with overlay */}
      <img
        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69948c0d6b8aa61f49f0a23d/b2dc11465_CrossFit_US-058.jpg"
        alt=""
        aria-hidden="true"
        fetchpriority="high"
        loading="eager"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80" />
      
      {/* Logo overlay */}
      <div className="absolute inset-0 flex items-center justify-center opacity-20 hidden">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69948c0d6b8aa61f49f0a23d/6f20a4dfe_image.png"
          alt="CrossFit Unbroken Spirit"
          width={500}
          height={500}
          className="w-1/2 max-w-2xl object-contain"
        />
      </div>
      
      {/* Geometric accent */}
      <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-blue-600/20 to-transparent transform skew-x-12 origin-top-right" />
      
      {/* Content */}
      <div className="relative z-10 w-full min-h-[100svh] flex flex-col items-center justify-center py-24 px-6">
        <motion.div
          className="text-center max-w-5xl mx-auto flex flex-col items-center gap-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="inline-block px-4 py-2 text-sm font-semibold tracking-widest text-sky-400 uppercase bg-sky-500/10 rounded-full border border-sky-500/30">
            {language === 'ro' ? (
              <>PENTRU TINE. PENTRU COMUNITATE. PENTRU PROGRES.</>
            ) : (
              <>BUILD STRENGTH. FIND COMMUNITY. SET PRs.</>
            )}
          </span>

          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight [text-wrap:balance]">
            {language === 'ro'
              ? <>CROSSFIT BUCUREȘTI. FORȚĂ. <span className="text-blue-500">COMUNITATE</span>.</>
              : <>CROSSFIT BUCHAREST. STRENGTH. <span className="text-blue-500">COMMUNITY</span>.</>
            }
          </h1>

          <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
            {t("heroSubtitle")}
          </p>

          {/* Free class CTA with pulse */}
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <motion.div
                animate={shouldReduceMotion ? {} : { scale: [1, 1.04, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              >
                <Button
                  size="lg"
                  onClick={onOpenFreeClass}
                  className="bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-500 hover:to-yellow-400 text-black px-6 sm:px-10 py-3 sm:py-6 text-sm sm:text-base md:text-lg font-black rounded-full shadow-xl shadow-amber-400/40 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 focus:ring-offset-black"
                >
                  {language === 'ro' ? 'Rezervă o Clasă Gratuită' : 'Book a Dropin/Free Class'}
                </Button>
              </motion.div>
              <Button
                size="lg"
                variant="outline"
                onClick={() => scrollToSection('starthere')}
                className="bg-transparent text-white hover:bg-white/35 border-2 border-white/50 hover:border-white px-4 sm:px-8 py-3 sm:py-6 text-xs sm:text-base md:text-lg font-bold rounded-full focus:outline-none focus:ring-2 focus:ring-sky-300 focus:ring-offset-2 focus:ring-offset-black"
              >
                {language === 'ro' ? 'Ce este CrossFitul?' : 'What is CrossFit?'}
              </Button>
            </div>
          </div>

          {/* Partners strip */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0, duration: 0.6 }}
            className="mt-2 flex flex-col items-center gap-3"
          >
            <p className="text-gray-400 text-xs uppercase tracking-widest">
              {language === 'ro' ? 'ACCEPTĂM CARDURI DE BENEFICII DE LA' : 'WE ACCEPT BENEFIT CARDS FROM'}
            </p>
            <button
              onClick={() => {
                sessionStorage.setItem('selectedPricingCategory', 'partners');
                window.dispatchEvent(new Event('selectPricingCategory'));
                scrollToSection('pricing');
              }}
              className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 shadow-2xl shadow-blue-500/20 backdrop-blur-md transition-transform duration-300 hover:scale-105 hover:shadow-blue-500/35"
            >
              {[
                { name: 'SanoPass', logo: 'https://media.base44.com/images/public/69948c0d6b8aa61f49f0a23d/f9c38259e_image.png' },
                { name: '7Card by Wellhub', logo: 'https://media.base44.com/images/public/69948c0d6b8aa61f49f0a23d/ba1690e6f_image.png' },
                { name: 'Edenred Benefit', logo: 'https://media.base44.com/images/public/69948c0d6b8aa61f49f0a23d/ffda322b0_image.png' },
              ].map((p) => (
                <img
                  key={p.name}
                  src={p.logo}
                  alt={p.name}
                  className="h-11 sm:h-12 object-contain opacity-100 drop-shadow-lg transition-transform duration-300 hover:scale-110 hover:animate-pulse"
                />
              ))}
            </button>
          </motion.div>
        </motion.div>
      </div>
      
      {/* Scroll indicator */}
      <motion.button
        type="button"
        aria-label="Scroll down"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 cursor-pointer bg-transparent border-0 p-2"
        animate={shouldReduceMotion ? {} : { y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        onClick={() => scrollToSection('about')}
      >
        <ChevronDown aria-hidden="true" className="w-8 h-8 text-white/60" />
      </motion.button>
    </section>
  );
}