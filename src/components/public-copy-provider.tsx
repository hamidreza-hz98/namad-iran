"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { SiteCopy } from "@/lib/content/site-copy";
const Context = createContext<SiteCopy>({});
export function PublicCopyProvider({
  copy,
  children,
}: {
  copy: SiteCopy;
  children: ReactNode;
}) {
  return <Context.Provider value={copy}>{children}</Context.Provider>;
}
export function usePublicCopy(): SiteCopy {
  return useContext(Context);
}
