import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, ExternalLink } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useLanguage } from '../LanguageProvider';



const PLACE_ID = 'ChIJmV_f1yr_sUARNEf83Ig3aYM';
const GOOGLE_MAPS_URL = `https://www.google.com/maps/search/?api=1&query=CrossFit+Unbroken+Spirit&query_place_id=${PLACE_ID}`;
const GOOGLE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${PLACE_ID}`;

const FALLBACK_REVIEWS = [
  { author_name: "Marius Paunescu", profile_photo_url: "https://lh3.googleusercontent.com/a-/ALV-UjV0eEw8WZN-8rYdJvM1M-CLV5KI3CL5TLdp1xg8o0ZPYk_ru4M=s128-c0x00000000-cc-rp-mo", rating: 5, relative_time_description: "Google review", text: "Tocmai am terminat cursul comunitar de CrossFit de aici și trebuie să spun că am fost plăcut impresionat de această nouă boxă. Locul este dotat cu echipamente de cea mai bună calitate, dar cel mai important, nivelul de profesionalism al antrenorului a fost remarcabil." },
  { author_name: "Auras Mihaiu", profile_photo_url: "https://lh3.googleusercontent.com/a-/ALV-UjUzgglOvbOeTFSWjzqxPVTY3r6I8nXxAJ3lwoaQq08-z-PMzKyG=s128-c0x00000000-cc-rp-mo-ba5", rating: 5, relative_time_description: "Google review", text: "Foarte faină atmosfera, recomand!" },
  { author_name: "Alina C.", profile_photo_url: "https://lh3.googleusercontent.com/a/ACg8ocIKtKM_kJucDSheY0o1tAP5kG4a-IGGVizyHyPieNpuF0q6bg=s128-c0x00000000-cc-rp-mo", rating: 5, relative_time_description: "Google review", text: "Recomand cu drag! Antrenorii stiu cum sa te ajute sa iti atingi obiectivele si sa iti depasesti limitele, indiferent de nivelul la care esti. In plus, echipamentele sunt in stare impecabila, sala este curata si muzica buna." },
];

function StarRating({ rating }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-zinc-600'}`}
        />
      ))}
    </div>
  );
}

function ReviewCard({ review, index, language }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = review.text.length > 160;
  const displayText = !expanded && isLong ? review.text.slice(0, 160) + '…' : review.text;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.08 }}
      className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-3 hover:border-yellow-400/30 transition-colors duration-300"
    >
      <div className="flex items-center gap-3">
        <img
          src={review.profile_photo_url}
          alt={review.author_name}
          loading="lazy"
          decoding="async"
          className="w-10 h-10 rounded-full object-cover border border-zinc-700"
        />
        <div>
          <p className="text-white font-semibold text-sm leading-tight">{review.author_name}</p>
          <p className="text-zinc-500 text-xs">{review.relative_time_description}</p>
        </div>
      </div>
      <StarRating rating={review.rating} />
      <p className="text-gray-300 text-sm leading-relaxed">
        {displayText}
        {isLong && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="ml-1 text-sky-400 hover:text-sky-300 font-semibold text-xs"
          >
            {expanded ? (language === 'ro' ? ' Mai puțin' : ' Less') : (language === 'ro' ? ' Mai mult' : ' More')}
          </button>
        )}
      </p>
    </motion.div>
  );
}

export default function GoogleReviewsSection() {
  const { language } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    base44.functions.invoke('getGoogleReviews', { refreshedAt: Date.now() })
      .then((res) => {
        if (res.data && res.data.reviews) setData(res.data);
      })
      .catch(() => {
        setData({ reviews: FALLBACK_REVIEWS, isFallback: true });
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="py-20 bg-black relative overflow-hidden">
      <div className="absolute top-1/3 left-0 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 right-0 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : data?.isFallback ? (
            <div className="relative mx-auto max-w-3xl rounded-3xl border border-yellow-400/30 bg-zinc-900 px-8 py-10 shadow-2xl shadow-yellow-500/10">
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-yellow-400/5 via-transparent to-yellow-400/5 pointer-events-none" />
              <div className="relative flex flex-col items-center gap-4 text-center">
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-10 opacity-90" />
                <div>
                  <h2 className="text-3xl font-black text-white">{language === 'ro' ? 'Recenzii Google' : 'Google Reviews'}</h2>
                  <p className="mt-2 text-sm text-zinc-400">{language === 'ro' ? 'Afișăm câteva recenzii Google; cele mai noi sunt pe Google Maps.' : 'Showing a few Google reviews; the newest ones are on Google Maps.'}</p>
                </div>
                <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-yellow-400/40 bg-yellow-400/10 px-5 py-2.5 text-sm font-bold text-yellow-400 hover:bg-yellow-400/20">
                  {language === 'ro' ? 'Vezi toate recenziile pe Google' : 'View all reviews on Google'}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          ) : data ? (
            <>
              {/* Mobile only: compact centered card */}
              <div className="sm:hidden inline-block">
                <div className="relative bg-zinc-900 border border-yellow-400/30 rounded-3xl px-10 py-8 shadow-2xl shadow-yellow-500/10 mb-6">
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-yellow-400/5 to-transparent pointer-events-none" />
                  <div className="flex items-center justify-center gap-2 mb-5">
                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-6 opacity-90" />
                    <span className="text-zinc-300 text-base font-semibold">
                      {language === 'ro' ? 'Recenzii' : 'Reviews'}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-5 mb-4">
                    <span className="text-8xl font-black text-white leading-none">{data.rating}</span>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1">
                        {[1,2,3,4,5].map((i) => (
                          <Star key={i} className="w-7 h-7 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="text-zinc-400 text-sm text-left">
                        {data.user_ratings_total} {language === 'ro' ? 'recenzii' : 'reviews'}
                      </p>
                    </div>
                  </div>
                  <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 text-sm font-semibold transition-colors">
                    {language === 'ro' ? 'Vezi pe Google Maps' : 'View on Google Maps'}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Tablet: same layout but larger Google logo */}
              <div className="hidden sm:block lg:hidden w-full">
                <div className="relative bg-zinc-900 border border-yellow-400/30 rounded-3xl px-10 py-8 shadow-2xl shadow-yellow-500/10 mb-6">
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-b from-yellow-400/5 to-transparent pointer-events-none" />
                  <div className="flex items-center justify-center gap-2 mb-5">
                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-14 opacity-90" />
                    <span className="text-zinc-300 text-base font-semibold">
                      {language === 'ro' ? 'Recenzii' : 'Reviews'}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-5 mb-4">
                    <span className="text-8xl font-black text-white leading-none">{data.rating}</span>
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-1">
                        {[1,2,3,4,5].map((i) => (
                          <Star key={i} className="w-7 h-7 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      <p className="text-zinc-400 text-sm text-left">
                        {data.user_ratings_total} {language === 'ro' ? 'recenzii' : 'reviews'}
                      </p>
                    </div>
                  </div>
                  <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 text-sm font-semibold transition-colors">
                    {language === 'ro' ? 'Vezi pe Google Maps' : 'View on Google Maps'}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Desktop: wide horizontal banner */}
              <div className="hidden lg:block w-full mb-6">
                <div className="relative bg-zinc-900 border border-yellow-400/30 rounded-3xl px-16 py-10 shadow-2xl shadow-yellow-500/10">
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-yellow-400/5 via-transparent to-yellow-400/5 pointer-events-none" />
                  <div className="flex items-center justify-between gap-12">
                    {/* Left: logo + label */}
                    <div className="flex flex-col items-start gap-2 flex-shrink-0">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-14 opacity-90" />
                      <span className="text-zinc-400 text-base font-medium">
                        {language === 'ro' ? 'Recenzii verificate' : 'Verified Reviews'}
                      </span>
                    </div>

                    {/* Center: big rating */}
                    <div className="flex items-center gap-8 flex-1 justify-center">
                      <span className="text-9xl font-black text-white leading-none">{data.rating}</span>
                      <div className="flex flex-col gap-3">
                        <div className="flex gap-1.5">
                          {[1,2,3,4,5].map((i) => (
                            <Star key={i} className="w-10 h-10 fill-yellow-400 text-yellow-400" />
                          ))}
                        </div>
                        <p className="text-zinc-400 text-base">
                          {language === 'ro' ? `Bazat pe ${data.user_ratings_total} recenzii` : `Based on ${data.user_ratings_total} reviews`}
                        </p>
                      </div>
                    </div>

                    {/* Right: CTA */}
                    <div className="flex flex-col items-end gap-3 flex-shrink-0">
                      <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 text-sm font-semibold transition-colors">
                        {language === 'ro' ? 'Vezi pe Google Maps' : 'View on Google Maps'}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <a href={GOOGLE_REVIEW_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-yellow-400/40 text-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20 font-bold text-sm transition-colors duration-150">
                        <Star className="w-4 h-4 fill-yellow-400" />
                        {language === 'ro' ? 'Lasă o recenzie' : 'Leave a Review'}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="relative mx-auto max-w-3xl rounded-3xl border border-yellow-400/30 bg-zinc-900 px-8 py-10 shadow-2xl shadow-yellow-500/10">
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-yellow-400/5 via-transparent to-yellow-400/5 pointer-events-none" />
              <div className="relative flex flex-col items-center gap-4 text-center">
                <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-10 opacity-90" />
                <div>
                  <h2 className="text-3xl font-black text-white">{language === 'ro' ? 'Recenzii Google' : 'Google Reviews'}</h2>
                  <p className="mt-2 text-sm text-zinc-400">{language === 'ro' ? 'Cele mai noi recenzii sunt disponibile direct pe Google Maps.' : 'The latest reviews are available directly on Google Maps.'}</p>
                </div>
                <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-yellow-400/40 bg-yellow-400/10 px-5 py-2.5 text-sm font-bold text-yellow-400 hover:bg-yellow-400/20">
                  {language === 'ro' ? 'Vezi recenziile pe Google' : 'View reviews on Google'}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}
        </motion.div>

        {!loading && data?.reviews?.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.reviews.map((review, i) => (
              <ReviewCard key={i} review={review} index={i} language={language} />
            ))}
          </div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mt-8 lg:hidden"
        >
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-yellow-400/40 text-yellow-400 bg-yellow-400/10 hover:bg-yellow-400/20 font-bold text-sm transition-colors duration-150"
          >
            <Star className="w-4 h-4 fill-yellow-400" />
            {language === 'ro' ? 'Lasă o recenzie pe Google' : 'Leave a Google Review'}
          </a>
        </motion.div>
      </div>
    </section>
  );
}