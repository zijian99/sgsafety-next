import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type FontScale = 'standard' | 'large' | 'xl';

interface AccessibilityContextValue {
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);
const A11Y_KEY = 'sgsafety_next_a11y_v1';

interface StoredA11y {
  fontScale?: FontScale;
  highContrast?: boolean;
  reducedMotion?: boolean;
}

function readStoredA11y(): StoredA11y {
  try {
    const raw = window.sessionStorage.getItem(A11Y_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredA11y;
  } catch {
    return {};
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const initial = readStoredA11y();
  const [fontScale, setFontScale] = useState<FontScale>(initial.fontScale ?? 'standard');
  const [highContrast, setHighContrast] = useState<boolean>(Boolean(initial.highContrast));
  const [reducedMotion, setReducedMotion] = useState<boolean>(Boolean(initial.reducedMotion));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontScale = fontScale;
    root.dataset.contrast = highContrast ? 'high' : 'normal';
    root.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
    try {
      window.sessionStorage.setItem(
        A11Y_KEY,
        JSON.stringify({ fontScale, highContrast, reducedMotion })
      );
    } catch {
      // sessionStorage 不可用时仅作用于当前 DOM
    }
  }, [fontScale, highContrast, reducedMotion]);

  return (
    <AccessibilityContext.Provider
      value={{
        fontScale,
        setFontScale,
        highContrast,
        setHighContrast,
        reducedMotion,
        setReducedMotion,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return ctx;
}
