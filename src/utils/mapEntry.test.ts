import { describe, expect, it } from "vitest";
import { isStoredMapImage, normalizeMapImageUrl, validEntry, type MapEntry } from "./mapEntry";

const entry: MapEntry = { id: "42d4d247-8b33-45f9-ab1e-d4977df94210", kind: "place",
  name: "Baía", category: "Porto", folder: "", description: "", fields: [],
  accent: "cyan", images: [], createdAt: 0, revision: 0 };
const direct = "https://i.imgur.com/abc.gif";
const hosted = "map-42d4d247-8b33-45f9-ab1e-d4977df94210-42d4d247-8b33-45f9-ab1e-d4977df94211.webp";

describe("referências de imagem do mapa", () => {
  it("normaliza links HTTPS sem exigir extensão, preservando parâmetros", () => {
    expect(normalizeMapImageUrl("  HTTPS://I.IMGUR.COM/abc.gif  ")).toBe(direct);
    expect(normalizeMapImageUrl("https://cdn.example.org/render?format=gif&id=1")).toBe("https://cdn.example.org/render?format=gif&id=1");
  });
  it("distingue imagens persistidas de marcadores temporários", () => {
    expect(isStoredMapImage(direct)).toBe(true);
    expect(isStoredMapImage(hosted)).toBe(true);
    expect(isStoredMapImage("new-0")).toBe(false);
    expect(validEntry({ ...entry, images: [direct, hosted, "new-0"] })).toBe(true);
    expect(validEntry({ ...entry, images: [direct, direct] })).toBe(false);
    expect(validEntry({ ...entry, kind: "folder", images: [direct, hosted] })).toBe(false);
  });
  it("rejeita esquemas inseguros, credenciais, endereços internos e links longos", () => {
    for (const value of ["http://i.imgur.com/abc.gif", "javascript:alert(1)", "blob:https://example.org/id",
      "https://user@cdn.example.org/a", "https://localhost/a", "https://0x7f000001/a", "https://[::1]/a",
      "https://cdn.local/a", "https://cdn.example.org:4430/a", "https://cdn.example.org/" + "a".repeat(2048),
      "https://cdn.example.org/a b", "https://cdn.example.org/a\\b"]) {
      expect(normalizeMapImageUrl(value)).toBeNull();
      expect(isStoredMapImage(value)).toBe(false);
    }
  });
});
