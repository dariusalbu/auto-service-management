import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_LABELS,
  ROLE_LABELS,
  TRANSLATIONS,
  type Language,
  type TranslationKey,
} from '../i18n/translations';
import {
  formatCategory,
  formatRole,
  type OrderStatus,
  type PartCategory,
  type Role,
} from '../types/api';

const STORAGE_KEY = 'autoservice_lang';

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tCategory: (category?: PartCategory | string | null) => string;
  tRole: (role?: Role | null) => string;
  tOrderStatus: (status?: OrderStatus | null) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ro' || saved === 'fr') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let text: string = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replace(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [lang]
  );

  const tCategory = useCallback(
    (category?: PartCategory | string | null) => {
      if (!category) return formatCategory(category);
      const map = CATEGORY_LABELS[lang] as Record<string, string>;
      return map[category] ?? formatCategory(category);
    },
    [lang]
  );

  const tRole = useCallback(
    (role?: Role | null) => {
      if (!role) return formatRole(role);
      return ROLE_LABELS[lang][role] ?? formatRole(role);
    },
    [lang]
  );

  const tOrderStatus = useCallback(
    (status?: OrderStatus | null) => {
      if (!status) return '';
      return ORDER_STATUS_LABELS[lang][status] ?? status;
    },
    [lang]
  );

  return (
    <I18nContext.Provider
      value={{ lang, setLang, t, tCategory, tRole, tOrderStatus }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
