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
    darkMode: 'Dark',
    lightMode: 'Light',
    liveBrand: 'ServiGo Live',
    next: 'Next',
    pros: 'Pros',
    hireNow: 'Hire Now',
    profile: 'Profile',
    readyToBook: 'Ready to Book',
    currentlyBusy: 'Currently Busy',
    availableForWork: 'Available for work',
    busyNow: 'Currently busy',
    perHr: '/hr',
    askPrice: 'Ask price',
    backToHome: 'Back to Home',
    filters: 'Filters',
    searchByName: 'Search by name...',
    foundProsPrefix: 'Found',
    foundProsSuffix: 'verified professionals',
    priceRange: 'Price Range (৳)',
    minRating: 'Minimum Rating',
    availability: 'Availability',
    onlyAvailable: 'Only Available',
    showAll: 'Show All',
    available: 'Available',
    busy: 'Busy',
    allLabel: 'All',
    about: 'About',
    expertise: 'Expertise',
    verified: 'Verified',
    hourlyRate: 'Hourly Rate',
    bookNow: 'Book Now',
    unavailable: 'Unavailable',
    readyToBookDesc: 'Choose your preferred date, time, address, and payment method securely on the next step.',
    locationOnBooking: 'Location available on booking',
    generalService: 'General Service',
    previous: 'Previous',
    noProfessionals: 'No professionals found',
    tryDifferentFilters: 'Try changing your search, price, rating, or availability filters.',
    clearFilters: 'Clear filters',
    kmAway: 'km away',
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
    darkMode: 'ডার্ক',
    lightMode: 'লাইট',
    liveBrand: 'ServiGo লাইভ',
    next: 'পরবর্তী',
    pros: 'কর্মী',
    hireNow: 'বুক করুন',
    profile: 'প্রোফাইল',
    readyToBook: 'বুকিংয়ের জন্য প্রস্তুত',
    currentlyBusy: 'এখন ব্যস্ত',
    availableForWork: 'কাজের জন্য প্রস্তুত',
    busyNow: 'এখন ব্যস্ত আছেন',
    perHr: '/ঘণ্টা',
    askPrice: 'দর জিজ্ঞাসা করুন',
    backToHome: 'হোমে ফিরুন',
    filters: 'ফিল্টার',
    searchByName: 'নাম দিয়ে খুঁজুন...',
    foundProsPrefix: 'পাওয়া গেছে',
    foundProsSuffix: 'জন বিশ্বস্ত পেশাদার',
    priceRange: 'মূল্য সীমা (৳)',
    minRating: 'সর্বনিম্ন রেটিং',
    availability: 'উপস্থিতি',
    onlyAvailable: 'শুধু ফ্রি কর্মী',
    showAll: 'সবাই দেখুন',
    available: 'ফ্রি আছেন',
    busy: 'ব্যস্ত',
    allLabel: 'সব',
    about: 'পরিচিতি',
    expertise: 'দক্ষতা',
    verified: 'ভেরিফায়েড',
    hourlyRate: 'ঘণ্টা প্রতি দর',
    bookNow: 'বুক করুন',
    unavailable: 'এখন ব্যস্ত',
    readyToBookDesc: 'পরবর্তী ধাপে আপনার সুবিধাজনক তারিখ, সময়, ঠিকানা এবং পেমেন্ট পদ্ধতি নিরাপদে নির্বাচন করুন।',
    locationOnBooking: 'বুকিংয়ের সময় লোকেশন দেখা যাবে',
    generalService: 'সাধারণ সার্ভিস',
    previous: 'আগের পেজ',
    noProfessionals: 'কোনো পেশাদার পাওয়া যায়নি',
    tryDifferentFilters: 'সার্চ, মূল্য, রেটিং অথবা উপস্থিতি ফিল্টার পরিবর্তন করে চেষ্টা করুন।',
    clearFilters: 'ফিল্টার রিসেট করুন',
    kmAway: 'কিমি দূরে',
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
