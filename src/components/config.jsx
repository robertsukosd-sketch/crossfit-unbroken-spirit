const FALLBACK_SITE_URL = 'https://unbroken.base44.app';
export const SITE_URL =
  typeof window !== 'undefined' && window.location && window.location.origin
    ? window.location.origin
    : FALLBACK_SITE_URL;
export const CONTACT_EMAIL = 'train@unbrokenspirit.ro';
export const PHONE_1 = '+40 748 838 767';
export const PHONE_2 = '+40 740 269 769';
export const GYM_ADDRESS = 'Splaiul Unirii 257-259, Sector 3, București';

export const QUICK_FOOTER_LINKS = [
  { label: 'home', href: '#hero' },
  { label: 'aboutUs', href: '#about' },
  { label: 'startHere', href: '#starthere' },
  { label: 'programs', href: '#programs' },
  { label: 'faq', href: '#faq' },
  { label: 'pricing', href: '#pricing' },
  { label: 'schedule', href: '#schedule' },
  { label: 'thunderwod', href: '#app-promo-section' },
  { label: 'contact', href: '#contact' },
];

export const scrollToSection = (id) => {
  const element = document.getElementById(id);
  if (element) {
    const navbarHeight = 80;
    const top = element.getBoundingClientRect().top + window.scrollY - navbarHeight;
    window.scrollTo({ top, behavior: 'smooth' });
  }
};

export const scrollToSectionWithDelay = (id, delay = 0) => {
  setTimeout(() => scrollToSection(id), delay);
};