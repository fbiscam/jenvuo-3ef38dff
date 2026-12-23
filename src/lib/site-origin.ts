/** Hosts that may appear in links we email. A caller-supplied address outside this list is ignored. */
export const DEFAULT_SITE_ORIGIN = "https://jenvu.com";
const EXTRA_HOSTS = ["jenvuo.lovable.app", "id-preview--06cd4260-299b-4286-8096-c43f2f596dee.lovable.app"];

/** Returns the origin for emailed links: the caller's only when it is one of our own sites, else jenvu.com. */
export function safeSiteOrigin(input: string | null | undefined): string {
  if (!input) return DEFAULT_SITE_ORIGIN;
  try {
    const url = new URL(input);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return DEFAULT_SITE_ORIGIN;
    const host = url.hostname.toLowerCase();
    if (host === "jenvu.com" || host.endsWith(".jenvu.com") || EXTRA_HOSTS.includes(host)) return `https://${host}`;
  } catch {
    // fall through
  }
  return DEFAULT_SITE_ORIGIN;
}
