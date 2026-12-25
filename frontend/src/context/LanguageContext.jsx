import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const TRANSLATIONS = Object.freeze({
  en: {
    login: 'Login',
    logout: 'Logout',
    dashboard: 'Dashboard',
    bookings: 'Bookings',
    workers: 'Workers',
    categories: 'Categories',
    profileSettings: 'Profile Settings',
    userManagement: 'User Management',
    heroTitle: 'How can we help you',
    heroTitleTail: 'today?',
    heroSubtitle: 'Book trusted professionals for your home instantly.',
    searchServicePlaceholder: 'Search for a service...',
    search: 'Search',
    topRatedWorkers: 'Top Rated Workers',
    topRatedSubtitle: 'Highly recommended professionals nearby',
    seeAll: 'See All',
    topRatedBadge: 'TOP RATED',
    allServices: 'All Services',
    serviceCategory: 'Service Category',
    selectCategory: 'Select your service category',
    customerReviews: 'Customer Reviews',
    noReviewsYet: 'No customer reviews yet.',
    rateService: 'Rate',
    reviewed: 'Rated',
    submitReview: 'Submit Review',
    reviewPlaceholder: 'Share how the service went (optional)...',
    reviewModalTitle: 'Rate this service',
    cancel: 'Cancel',
    loadingServices: 'Loading services...',
    loadingWorkers: 'Loading top professionals...',
  },
  bn: {
    login: 'লগইন',
    logout: 'লগআউট',
    dashboard: 'ড্যাশবোর্ড',
    bookings: 'বুকিংসমূহ',
    workers: 'কর্মীসমূহ',
    categories: 'ক্যাটাগরি',
    profileSettings: 'প্রোফাইল সেটিংস',
    userManagement: 'ইউজার ম্যানেজমেন্ট',
    heroTitle: 'আজ আপনাকে কীভাবে',
    heroTitleTail: 'সাহায্য করতে পারি?',
    heroSubtitle: 'আপনার ঘরের কাজের জন্য বিশ্বস্ত পেশাদার বুক করুন মুহূর্তেই।',
    searchServicePlaceholder: 'সার্ভিস খুঁজুন...',
    search: 'খুঁজুন',
    topRatedWorkers: 'শীর্ষ রেটেড কর্মী',
    topRatedSubtitle: 'আপনার কাছাকাছি বিশ্বস্ত পেশাদারগণ',
    seeAll: 'সব দেখুন',
    topRatedBadge: 'শীর্ষ রেটেড',
    allServices: 'সকল সার্ভিস',
    serviceCategory: 'সার্ভিস ক্যাটাগরি',
    selectCategory: 'আপনার সার্ভিস ক্যাটাগরি নির্বাচন করুন',
    customerReviews: 'গ্রাহকদের রিভিউ',
    noReviewsYet: 'এখনো কোনো রিভিউ নেই।',
    rateService: 'রেট করুন',
    reviewed: 'রেটেড',
    submitReview: 'রিভিউ জমা দিন',
    reviewPlaceholder: 'সার্ভিসটি কেমন ছিল লিখুন (ঐচ্ছিক)...',
    reviewModalTitle: 'সার্ভিসটি রেট করুন',
    cancel: 'বাতিল',
    loadingServices: 'সার্ভিস লোড হচ্ছে...',
    loadingWorkers: 'শীর্ষ কর্মী লোড হচ্ছে...',
  }
});

const defaultValue = {
  language: 'en',
  setLanguage: () => { },
  toggleLanguage: () => { },
  t: (key) => TRANSLATIONS.en[key] ?? key,
  categoryLabel: (category) => category?.name || ''
};

const LanguageContext = createContext(defaultValue);

// Provider and hook intentionally share one module as a compact subsystem.
// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);

// eslint-disable-next-line react-refresh/only-export-components
export const getCategoryLabel = (category, language = 'en') => {
  if (!category) return '';
  if (language === 'bn' && category.nameBn) return category.nameBn;
  return category.name || category.nameBn || '';
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem('servigo_lang') === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    try {
      localStorage.setItem('servigo_lang', language);
    } catch {
      // Preference remains active for this session even if storage is blocked.
    }
  }, [language]);

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const t = useCallback(
    (key) => TRANSLATIONS[language]?.[key] ?? TRANSLATIONS.en[key] ?? key,
    [language]
  );

  const categoryLabel = useCallback(
    (category) => getCategoryLabel(category, language),
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t, categoryLabel }),
    [language, toggleLanguage, t, categoryLabel]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export default LanguageProvider;
