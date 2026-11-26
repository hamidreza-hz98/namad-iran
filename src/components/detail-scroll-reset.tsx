"use client";
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function DetailScrollReset() {
  const pathname = usePathname();
  const previous = useRef(pathname);
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (!window.location.hash) {
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      const frame = window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      });
      // The router can restore the previous position after a history navigation.
      const timer = window.setTimeout(() => {
        if (!window.location.hash) {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        }
        root.style.scrollBehavior = previousBehavior;
      }, 100);
      return () => {
        window.cancelAnimationFrame(frame);
        window.clearTimeout(timer);
        root.style.scrollBehavior = previousBehavior;
      };
    }
  }, [pathname]);
  return null;
}
