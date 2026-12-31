'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';

type GenderTheme = 'IKHWAN' | 'AKHWAT';

interface ThemeContextType {
  genderTheme: GenderTheme;
  setGenderTheme: (gender: GenderTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function getGenderThemeColors(genderTheme: GenderTheme, isDark: boolean): string {
  if (genderTheme === 'IKHWAN') {
    return isDark 
      ? 'bg-gradient-to-r from-teal-600 to-lime-500 text-white' 
      : 'bg-gradient-to-r from-emerald-600 to-lime-500 text-white';
  } else {
    return isDark 
      ? 'bg-gradient-to-r from-teal-500 to-rose-400 text-white' 
      : 'bg-gradient-to-r from-teal-500 to-rose-400 text-white';
  }
}

/** Tampilan selalu terang di semua perangkat; yang diingat di sini hanya warna putra atau putri. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [genderTheme, setGenderThemeState] = useState<GenderTheme>('IKHWAN');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedGender = localStorage.getItem('genderTheme') as GenderTheme | null;
    if (storedGender) {
      setGenderThemeState(storedGender);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('genderTheme', genderTheme);
    }
  }, [genderTheme, mounted]);

  const setGenderTheme = (newGender: GenderTheme) => {
    setGenderThemeState(newGender);
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return <>{children}</>;
  }

  return (
    <ThemeContext.Provider value={{ genderTheme, setGenderTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    return {
      genderTheme: 'IKHWAN' as const,
      setGenderTheme: () => {},
    };
  }
  return context;
}
