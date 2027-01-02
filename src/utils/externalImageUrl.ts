export const maxExternalImageUrlLength = 2048;

// External images are browser-only HTTPS links. Never accept credentials,
// local network addresses, nonstandard ports, or non-HTTP image schemes.
export function normalizeExternalImageUrl(input: string): string | null {
  const value = input.trim();
  if (!/^https:\/\//i.test(value) || value.length > maxExternalImageUrlLength ||
      value.includes("\\") || Array.from(value).some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !host.includes(".") || /^\d+(?:\.\d+){3}$/.test(host) || host.includes(":") ||
        /(?:^|\.)(?:localhost|local|internal|lan|home|test|invalid)$/.test(host)) return null;
    return url.href.length <= maxExternalImageUrlLength ? url.href : null;
  } catch { return null; }
}

export function isExternalImageUrl(value: unknown): value is string {
  return typeof value === "string" && normalizeExternalImageUrl(value) === value;
}

