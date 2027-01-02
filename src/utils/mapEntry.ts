import { isNpcAccent, type NpcAccent } from "../config/npcAccents";

export const mapId = /^[a-f0-9-]{36}$/;
export const mapImage = /^map-[a-f0-9-]{36}-[a-f0-9-]{36}\.(webp|jpg|png|gif)$/;
export const maxMapImageUrlLength = 2048;
export const maxImages = 8;

// External images are browser-only HTTPS links. Never accept credentials,
// local network addresses, nonstandard ports, or non-HTTP image schemes.
export function normalizeMapImageUrl(input: string): string | null {
  const value = input.trim();
  if (!/^https:\/\//i.test(value) || value.length > maxMapImageUrlLength ||
      value.includes("\\") || Array.from(value).some(char => char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127)) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !host.includes(".") || /^\d+(?:\.\d+){3}$/.test(host) || host.includes(":") ||
        /(?:^|\.)(?:localhost|local|internal|lan|home|test|invalid)$/.test(host)) return null;
    return url.href.length <= maxMapImageUrlLength ? url.href : null;
  } catch { return null; }
}

export function isExternalMapImage(value: unknown): value is string {
  return typeof value === "string" && normalizeMapImageUrl(value) === value;
}

export function isStoredMapImage(value: unknown): value is string {
  return typeof value === "string" && (mapImage.test(value) || isExternalMapImage(value));
}
export const maxBatch = 16 * 1024 * 1024;
export type MapEntry = {
  id: string;
  kind: "place" | "folder";
  name: string;
  category: string;
  folder: string;
  description: string;
  fields: [string, string][];
  accent: NpcAccent;
  images: string[];
  createdAt: number;
  revision: number;
};

export function validEntry(entry: MapEntry) {
  return entry && (entry.kind === "place" || entry.kind === "folder") &&
    typeof entry.name === "string" && !!entry.name.trim() && entry.name.length <= 120 &&
    typeof entry.category === "string" && entry.category.length <= 60 &&
    typeof entry.description === "string" && entry.description.length <= 16000 &&
    typeof entry.folder === "string" && (!entry.folder || mapId.test(entry.folder)) &&
    isNpcAccent(entry.accent) && Number.isSafeInteger(entry.revision) && entry.revision >= 0 &&
    Array.isArray(entry.fields) && entry.fields.length <= 20 &&
    entry.fields.every(pair => Array.isArray(pair) && pair.length === 2 &&
      typeof pair[0] === "string" && pair[0].trim() && pair[0].length <= 80 &&
      typeof pair[1] === "string" && pair[1].length <= 1000) &&
    Array.isArray(entry.images) && entry.images.length <= (entry.kind === "folder" ? 1 : maxImages) &&
    entry.images.every(key => isStoredMapImage(key) || (typeof key === "string" && /^new-[0-7]$/.test(key))) &&
    new Set(entry.images).size === entry.images.length;
}
