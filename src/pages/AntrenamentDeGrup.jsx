import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, MapPin, Users, Phone, Check } from 'lucide-react';
import { GYM_ADDRESS } from '@/components/config';

const PAGE_URL = 'https://www.unbrokenspirit.ro/antrenament-de-grup-bucuresti';
const TITLE = 'Antrenament de grup București | CrossFit Unbroken Spirit';
const DESCRIPTION = 'Antrenament de grup în București la CrossFit Unbroken Spirit: clase de 60 de minute, grupe mici, antrenori certificați. Prima clasă gratuită, Splaiul Unirii 257-259.';

const FAQ = [
  {
    q: 'Ce este antrenamentul de grup la CrossFit Unbroken Spirit?',
    a: 'Este o clasă de CrossFit de 60 de minute, ghidată de un antrenor certificat, în care toți participanții fac același antrenament, adaptat nivelului fiecăruia. Include încălzire ghidată, o parte de forță sau tehnică, antrenamentul zilei (WOD) și stretching.',
  },
  {
    q: 'Trebuie să fiu în formă ca să particip?',
    a: 'Nu. Antrenamentul de grup este potrivit și pentru începători, pentru că fiecare mișcare poate fi adaptată. Antrenorul explică tehnica de la zero și crește intensitatea doar când ești pregătit.',
  },
  {
    q: 'Câte persoane sunt într-o grupă?',
    a: 'Lucrăm în grupe mici, ca antrenorul să poată corecta fiecare mișcare. Nu ai nevoie de experiență anterioară și nu trebuie să vii cu echipament propriu.',
  },
  {
    q: 'Cât costă antrenamentul de grup în București?',
    a: 'Abonamentele la CrossFit Unbroken Spirit pornesc de la 320 RON pe lună pentru 8 clase, 400 RON pentru 12 clase și 500 RON pentru nelimitat. Prima clasă este gratuită.',
  },
  {
    q: 'Cum rezerv o clasă de grup?',
    a: 'Rezervi online din formularul de pe site sau ne scrii pe WhatsApp la 0748 838 767. Sala este pe Splaiul Unirii 257-259, lângă metroul Mihai Bravu, cu parcare gratuită.',
  },
];

const STEPS = [
  { title: 'Încălzire ghidată', text: 'Mobilitate și activare, ca să intri în efort fără risc.' },
  { title: 'Forță sau tehnică', text: 'Lucrăm o ridicare sau o mișcare de gimnastică, cu explicații pas cu pas.' },
  { title: 'WOD, antrenamentul zilei', text: 'Partea intensă, construită diferit în fiecare zi, scalată la nivelul tău.' },
  { title: 'Stretching și feedback', text: 'Încheiem cu mobilitate și discuția despre ce ai de lucrat până data viitoare.' },
];

function usePageSeo() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = TITLE;
    document.documentElement.lang = 'ro';

    let meta = document.querySelector('meta[name="description"]');
    const previousDescription = meta?.getAttribute('content') || '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', DESCRIPTION);

    let canonical = document.querySelector('link[rel="canonical"]');
    const previousCanonical = canonical?.getAttribute('href') || '';
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', PAGE_URL);

    const schemas = [
      {
        id: 'schema-group-service',
        data: {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: 'Antrenament de grup CrossFit în București',
          serviceType: 'Antrenament de grup',
          description: DESCRIPTION,
          areaServed: { '@type': 'City', name: 'București' },
          provider: {
            '@type': 'SportsActivityLocation',
            name: 'CrossFit Unbroken Spirit',
            url: 'https://www.unbrokenspirit.ro',
            telephone: '+40748838767',
            address: {
              '@type': 'PostalAddress',
              streetAddress: 'Splaiul Unirii 257-259',
              addressLocality: 'București',
              addressCountry: 'RO',
              postalCode: '030145',
            },
          },
          offers: [
            { '@type': 'Offer', name: 'Abonament 8 clase', price: '320', priceCurrency: 'RON' },
            { '@type': 'Offer', name: 'Abonament 12 clase', price: '400', priceCurrency: 'RON' },
            { '@type': 'Offer', name: 'Abonament nelimitat', price: '500', priceCurrency: 'RON' },
          ],
        },
      },
      {
        id: 'schema-group-faq',
        data: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        },
      },
      {
        id: 'schema-group-breadcrumb',
        data: {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Acasă', item: 'https://www.unbrokenspirit.ro/' },
            { '@type': 'ListItem', position: 2, name: 'Antrenament de grup', item: PAGE_URL },
          ],
        },
      },
    ];

    schemas.forEach(({ id, data }) => {
      const el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      el.textContent = JSON.stringify(data);
      document.head.appendChild(el);
    });

    return () => {
      document.title = previousTitle;
      if (previousDescription) meta.setAttribute('content', previousDescription);
      if (previousCanonical) canonical.setAttribute('href', previousCanonical);
      schemas.forEach(({ id }) => document.getElementById(id)?.remove());
    };
  }, []);
}

export default function AntrenamentDeGrup() {
  usePageSeo();

  return (
    <main className="min-h-screen bg-black text-white">
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="absolute left-0 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 translate-x-1/3 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-4xl px-6">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-sky-400 hover:text-sky-300">
            <ArrowLeft className="h-4 w-4" />
            Înapoi la pagina principală
          </Link>

          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm font-bold text-sky-300">
            <Users className="h-4 w-4" />
            Antrenament de grup
          </p>

          <h1 className="text-3xl font-black leading-tight sm:text-4xl md:text-5xl">
            Antrenament de grup în București, la CrossFit Unbroken Spirit
          </h1>

          <p className="mt-6 text-base leading-8 text-gray-300 sm:text-lg">
            Antrenamentul de grup este forma în care lucrăm aproape toate clasele: 60 de minute, grupe mici și un
            antrenor care corectează fiecare mișcare. Fie că este primul tău antrenament de CrossFit sau vrei să
            crești la haltere, programul zilei se adaptează nivelului tău, nu invers.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/book-free-session"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-6 py-3 text-sm font-black text-black shadow-lg shadow-amber-400/30 transition-colors hover:from-amber-500 hover:to-yellow-400 sm:text-base"
            >
              Rezervă prima clasă gratuită
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="tel:+40748838767"
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-white/40 px-6 py-3 text-sm font-bold text-white transition-colors hover:border-white sm:text-base"
            >
              <Phone className="h-4 w-4" />
              0748 838 767
            </a>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <Clock className="mb-3 h-5 w-5 text-sky-400" />
              <p className="text-sm font-bold text-white">60 de minute</p>
              <p className="mt-1 text-sm text-gray-400">Încălzire, forță, WOD și stretching.</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <Users className="mb-3 h-5 w-5 text-sky-400" />
              <p className="text-sm font-bold text-white">Grupe mici</p>
              <p className="mt-1 text-sm text-gray-400">Atenție individuală la fiecare clasă.</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <MapPin className="mb-3 h-5 w-5 text-sky-400" />
              <p className="text-sm font-bold text-white">Splaiul Unirii 257-259</p>
              <p className="mt-1 text-sm text-gray-400">Metrou Mihai Bravu, parcare gratuită.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-900 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-2xl font-black sm:text-3xl">Cum decurge o clasă de grup</h2>
          <p className="mt-3 text-gray-300">
            Fiecare clasă urmează aceeași structură, ca să știi exact la ce să te aștepți, indiferent de ziua în care vii.
          </p>
          <ol className="mt-8 space-y-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-500/15 text-sm font-black text-sky-300">
                  {index + 1}
                </span>
                <div>
                  <p className="font-bold text-white">{step.title}</p>
                  <p className="mt-1 text-sm text-gray-400">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-zinc-900 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-2xl font-black sm:text-3xl">Pentru cine este antrenamentul de grup</h2>
          <ul className="mt-6 space-y-3 text-gray-300">
            {[
              'Pentru începători care nu au făcut niciodată CrossFit.',
              'Pentru persoane care vor să slăbească sau să câștige forță, cu programare fixă.',
              'Pentru sportivi care vor să lucreze haltere, gimnastică și condiționare în același loc.',
              'Pentru cei care se antrenează mai bine alături de alți oameni decât singuri.',
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <Check className="mt-1 h-5 w-5 flex-shrink-0 text-sky-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
            <h3 className="text-lg font-bold">Program și prețuri</h3>
            <p className="mt-3 text-sm text-gray-300">
              Clase de luni până vineri între 06:00 și 21:00, iar sâmbăta între 09:00 și 13:00. Abonamentele pornesc
              de la 320 RON pe lună pentru 8 clase, 400 RON pentru 12 clase și 500 RON pentru nelimitat.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm">
              <a href="/#schedule" className="font-semibold text-sky-400 hover:text-sky-300">
                Vezi orarul complet
              </a>
              <a href="/#pricing" className="font-semibold text-sky-400 hover:text-sky-300">
                Vezi toate abonamentele
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-900 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-6">
          <h2 className="text-2xl font-black sm:text-3xl">Întrebări frecvente despre antrenamentul de grup</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
                <summary className="cursor-pointer list-none font-bold text-white marker:hidden">
                  {item.q}
                </summary>
                <p className="mt-3 text-sm leading-7 text-gray-400">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-zinc-900 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-6">
          <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-950/60 to-zinc-900 p-8 text-center">
            <h2 className="text-2xl font-black sm:text-3xl">Vino la un antrenament de grup</h2>
            <p className="mx-auto mt-3 max-w-xl text-gray-300">
              Prima clasă este gratuită și nu ai nevoie de experiență. Ne găsești la {GYM_ADDRESS}, cu parcare gratuită.
            </p>
            <Link
              to="/book-free-session"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-7 py-3 text-sm font-black text-black shadow-lg shadow-amber-400/30 transition-colors hover:from-amber-500 hover:to-yellow-400 sm:text-base"
            >
              Rezervă o clasă gratuită
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-6 text-sm text-gray-400">
              Citește și <Link to="/articole" className="font-semibold text-sky-400 hover:text-sky-300">articolele despre CrossFit</Link>{' '}
              sau vezi <Link to="/about" className="font-semibold text-sky-400 hover:text-sky-300">despre sală și antrenori</Link>.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}