export type SiteCopy = Record<string, string>;
/** Registry keys are stable hashes of a source location and its original copy. */
export function siteText(
  copy: SiteCopy,
  key: string,
  fallback: string,
): string {
  return copy[key]?.trim() || fallback;
}

export function siteFormat(
  copy: SiteCopy,
  key: string,
  fallback: string,
  values: Record<string, string | number>,
): string {
  return siteText(copy, key, fallback).replace(
    /\{([a-z]+)\}/g,
    (token, name: string) =>
      Object.hasOwn(values, name) ? String(values[name]) : token,
  );
}
