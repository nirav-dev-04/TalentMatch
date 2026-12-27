import { useCallback, useState } from 'react';

type SidebarRole = 'candidate' | 'recruiter' | 'admin';

function getDefaultCollapsed(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  // Compact by default on tablet (768px-1023px), expanded by default on desktop (>= 1024px)
  const isTabletOnly = window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches;
  return isTabletOnly;
}

export function useSidebarPreference(role: SidebarRole): [boolean, () => void] {
  const storageKey = `talentmatch_sidebar_collapsed_${role}`;

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // Ignore storage access errors
    }
    return getDefaultCollapsed();
  });

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(storageKey, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, [storageKey]);

  return [collapsed, toggleCollapsed];
}
