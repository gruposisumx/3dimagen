import React, { createContext, useContext, useEffect, useState } from 'react';
import { settingsService } from '../services/settingsService';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
  theme: Theme;
  actualTheme: 'light' | 'dark';
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>('light');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    let mounted = true;

    const initializeTheme = () => {
      try {
        const settings = settingsService.getSettings();
        if (mounted) {
          setThemeState(settings.theme);
          updateActualTheme(settings.theme);
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Error initializing theme:', error);
        if (mounted) {
          setThemeState('light');
          updateActualTheme('light');
          setIsInitialized(true);
        }
      }
    };

    initializeTheme();

    const unsubscribe = settingsService.subscribe((newSettings) => {
      if (mounted) {
        setThemeState(newSettings.theme);
        updateActualTheme(newSettings.theme);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const updateActualTheme = React.useCallback((themeValue: Theme) => {
    if (isApplying) return; // Prevent concurrent theme applications
    
    setIsApplying(true);
    
    let resolvedTheme: 'light' | 'dark' = 'light';

    if (themeValue === 'system') {
      resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      resolvedTheme = themeValue;
    }

    setActualTheme(resolvedTheme);
    
    // Apply theme to document
    const root = document.documentElement;
    const body = document.body;
    
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
    }
    
    setIsApplying(false);
  }, [isApplying]);

  const setTheme = (newTheme: Theme) => {
    try {
      settingsService.updateSettings({ theme: newTheme });
    } catch (error) {
      console.error('Error updating theme:', error);
    }
  };

  // Listen for system theme changes
  useEffect(() => {
    if (!isInitialized || theme !== 'system' || isApplying) return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = React.useCallback(() => {
      if (!isApplying) {
        updateActualTheme('system');
      }
    }, [updateActualTheme, isApplying]);
    
    try {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    } catch (error) {
      // Fallback for older browsers
      try {
        mediaQuery.addListener(handleChange);
        return () => mediaQuery.removeListener(handleChange);
      } catch (fallbackError) {
        console.warn('Unable to listen for system theme changes:', fallbackError);
      }
    }
  }, [theme, isInitialized, isApplying, updateActualTheme]);

  // Don't render children until theme is initialized to prevent flash
  if (!isInitialized) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, actualTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}