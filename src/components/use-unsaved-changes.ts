"use client";
import { useCallback, useEffect, useRef } from "react";

const message = "تغییرات ذخیره‌نشده دارید. آیا می‌خواهید بدون ذخیره خارج شوید؟";

/** Tracks the last loaded/saved snapshot and protects ordinary link and document navigation. */
export function useUnsavedChanges(value: unknown) {
  const baseline = useRef<string | null>(null);
  const current = useRef<string | undefined>(undefined);
  const serialized = JSON.stringify(value);
  useEffect(() => {
    current.current = serialized;
  }, [serialized]);
  const reset = useCallback((snapshot: unknown) => {
    baseline.current = JSON.stringify(snapshot);
    current.current = baseline.current;
  }, []);
  const isDirty = useCallback(
    () => baseline.current !== null && current.current !== baseline.current,
    [],
  );
  const confirmDiscard = useCallback(
    () => !isDirty() || window.confirm(message),
    [isDirty],
  );

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!isDirty()) return;
      event.preventDefault();
      event.returnValue = "";
    }
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")
      )
        return;
      const destination = new URL(anchor.href, window.location.href);
      if (
        destination.href === window.location.href ||
        (destination.origin === window.location.origin &&
          destination.pathname === window.location.pathname &&
          destination.search === window.location.search &&
          destination.hash)
      )
        return;
      if (!confirmDiscard()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    function beforeAdminLeave(event: Event) {
      if (!confirmDiscard()) event.preventDefault();
    }
    window.addEventListener("admin:before-leave", beforeAdminLeave);
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("admin:before-leave", beforeAdminLeave);
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [confirmDiscard, isDirty]);
  return { reset, confirmDiscard };
}
