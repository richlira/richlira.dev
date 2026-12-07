'use client';

import { useEffect, useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

// Notified when the user toggles: sessionStorage fires no event in its own tab
const toggleListeners = new Set<() => void>();

// Get current system theme from CSS media query
const getSystemTheme = (): Theme =>
  window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';

// Theme the user toggled in THIS session only (sessionStorage), if any
const getSessionTheme = (): Theme | null => {
  const sessionTheme = sessionStorage.getItem('theme');
  return sessionTheme === 'light' || sessionTheme === 'dark' ? sessionTheme : null;
};

// A session override wins; otherwise follow the system theme
const getTheme = (): Theme => getSessionTheme() ?? getSystemTheme();

// No theme on the server: the toggle renders only after hydration
const getServerTheme = (): Theme | null => null;

const subscribe = (onChange: () => void) => {
  // Listen for system theme changes
  const mediaQuery = window.matchMedia(DARK_QUERY);
  mediaQuery.addEventListener('change', onChange);
  toggleListeners.add(onChange);
  return () => {
    mediaQuery.removeEventListener('change', onChange);
    toggleListeners.delete(onChange);
  };
};

export default function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, getServerTheme);

  useEffect(() => {
    const sessionTheme = getSessionTheme();
    if (sessionTheme) {
      // User toggled theme in this session, apply it
      document.documentElement.setAttribute('data-theme', sessionTheme);
    } else {
      // No session override: let CSS handle it via prefers-color-scheme
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  const toggleTheme = () => {
    const newTheme: Theme = getTheme() === 'dark' ? 'light' : 'dark';
    // Save to sessionStorage (only persists for this browser session/tab)
    sessionStorage.setItem('theme', newTheme);
    // Apply via data-theme attribute for manual override
    document.documentElement.setAttribute('data-theme', newTheme);
    toggleListeners.forEach((notify) => notify());
  };

  if (theme === null) return null;

  return (
    <button
      onClick={toggleTheme}
      className="theme-toggle"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5"/>
          <line x1="12" y1="1" x2="12" y2="3"/>
          <line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/>
          <line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      )}
    </button>
  );
}
