"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const STORAGE_KEY = "pricely:wishlist";
const TARGETS_KEY = "pricely:wishlist-targets";

export type TargetPriceAlert = {
  targetAed: number;
  savedAt: string;
};

type SetTargetOptions = {
  addToWishlist?: boolean;
};

type WishlistContextValue = {
  items: string[];
  targets: Record<string, TargetPriceAlert>;
  count: number;
  ready: boolean;
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  clear: () => void;
  setTarget: (
    slug: string,
    targetAed: number | null,
    options?: SetTargetOptions,
  ) => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

function sanitiseTargets(value: unknown): Record<string, TargetPriceAlert> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, TargetPriceAlert> = {};

  for (const [slug, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!slug) continue;

    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      result[slug] = { targetAed: Math.round(raw), savedAt: new Date().toISOString() };
      continue;
    }

    if (raw && typeof raw === "object") {
      const candidate = raw as { targetAed?: unknown; savedAt?: unknown };
      if (
        typeof candidate.targetAed === "number" &&
        Number.isFinite(candidate.targetAed) &&
        candidate.targetAed > 0
      ) {
        result[slug] = {
          targetAed: Math.round(candidate.targetAed),
          savedAt:
            typeof candidate.savedAt === "string"
              ? candidate.savedAt
              : new Date().toISOString(),
        };
      }
    }
  }

  return result;
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<string[]>([]);
  const [targets, setTargets] = useState<Record<string, TargetPriceAlert>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((item): item is string => typeof item === "string"));
        }
      }
    } catch {
      // ignore malformed storage
    }

    try {
      const storedTargets = window.localStorage.getItem(TARGETS_KEY);
      if (storedTargets) {
        setTargets(sanitiseTargets(JSON.parse(storedTargets)));
      }
    } catch {
      // ignore malformed storage
    }

    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage may be unavailable
    }
  }, [items, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(TARGETS_KEY, JSON.stringify(targets));
    } catch {
      // storage may be unavailable
    }
  }, [targets, ready]);

  const add = useCallback((slug: string) => {
    setItems((current) =>
      current.includes(slug) ? current : [...current, slug],
    );
  }, []);

  const remove = useCallback((slug: string) => {
    setItems((current) => current.filter((item) => item !== slug));
    setTargets((current) => {
      if (!(slug in current)) return current;
      const next = { ...current };
      delete next[slug];
      return next;
    });
  }, []);

  const toggle = useCallback(
    (slug: string) => {
      if (items.includes(slug)) {
        setItems((current) => current.filter((item) => item !== slug));
        setTargets((current) => {
          if (!(slug in current)) return current;
          const next = { ...current };
          delete next[slug];
          return next;
        });
      } else {
        setItems((current) =>
          current.includes(slug) ? current : [...current, slug],
        );
      }
    },
    [items],
  );

  const clear = useCallback(() => {
    setItems([]);
    setTargets({});
  }, []);

  const setTarget = useCallback(
    (slug: string, targetAed: number | null, options?: SetTargetOptions) => {
      if (targetAed === null || !Number.isFinite(targetAed) || targetAed <= 0) {
        setTargets((current) => {
          if (!(slug in current)) return current;
          const next = { ...current };
          delete next[slug];
          return next;
        });
        return;
      }

      const rounded = Math.round(targetAed);
      setTargets((current) => ({
        ...current,
        [slug]: { targetAed: rounded, savedAt: new Date().toISOString() },
      }));

      if (options?.addToWishlist) {
        setItems((current) =>
          current.includes(slug) ? current : [...current, slug],
        );
      }
    },
    [],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      items,
      targets,
      count: items.length,
      ready,
      has: (slug: string) => items.includes(slug),
      toggle,
      add,
      remove,
      clear,
      setTarget,
    }),
    [items, targets, ready, toggle, add, remove, clear, setTarget],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
}
