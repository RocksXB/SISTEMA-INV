import { isNpcAccent, type NpcAccent } from "../config/npcAccents";
import { isExternalImageUrl } from "./externalImageUrl";

export const mapId = /^[a-f0-9-]{36}$/;
export const mapImage = /^map-[a-f0-9-]{36}-[a-f0-9-]{36}\.(webp|jpg|png|gif)$/;
export { maxExternalImageUrlLength as maxMapImageUrlLength, normalizeExternalImageUrl as normalizeMapImageUrl,
  isExternalImageUrl as isExternalMapImage } from "./externalImageUrl";
export const maxImages = 8;
export function isStoredMapImage(value: unknown): value is string {
  return typeof value === "string" && (mapImage.test(value) || isExternalImageUrl(value));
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
