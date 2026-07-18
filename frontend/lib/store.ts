import { create } from 'zustand';

interface OrionState {
  theme: 'dark' | 'light';
  lang: 'en' | 'ar';
  setTheme: (theme: 'dark' | 'light') => void;
  setLang: (lang: 'en' | 'ar') => void;
  toggleTheme: () => void;
  toggleLang: () => void;
}

export const useOrionStore = create<OrionState>((set) => ({
  theme: 'dark',
  lang: 'en',
  
  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('orion_theme', theme);
      document.documentElement.setAttribute('data-theme', theme);
    }
    set({ theme });
  },
  
  setLang: (lang) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('orion_lang', lang);
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }
    set({ lang });
  },
  
  toggleTheme: () => set((state) => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    if (typeof window !== 'undefined') {
      localStorage.setItem('orion_theme', next);
      document.documentElement.setAttribute('data-theme', next);
    }
    return { theme: next };
  }),
  
  toggleLang: () => set((state) => {
    const next = state.lang === 'en' ? 'ar' : 'en';
    if (typeof window !== 'undefined') {
      localStorage.setItem('orion_lang', next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
    }
    return { lang: next };
  }),
}));
