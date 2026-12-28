import { describe, expect, it } from "vitest";
import { mapTree } from "./mapTree";
import { validEntry, type MapEntry } from "./mapEntry";

function folder(n: number, name: string, parent?: MapEntry): MapEntry {
  return { id: String(n).padStart(36, "0"), name, kind: "folder", folder: parent?.id ?? "",
    accent: "cyan", description: "", category: "", images: [], fields: [], revision: 1, createdAt: 0 };
}
const region = folder(1, "Nova Europa");
const country = folder(2, "Portugal", region);
const city = folder(3, "Lisboa", country);
const place: MapEntry = { ...folder(4, "Torre", city), kind: "place", images: ["torre.png"] };
const other = folder(5, "Nova África");

describe("hierarquia do mapa", () => {
  it("resolve caminhos, pesquisa e capas em vários níveis fora de ordem", () => {
    const tree = mapTree([place, city, country, other, region]);
    expect(validEntry(city)).toBe(true);
    expect(tree.label(city.id)).toBe("Nova Europa › Portugal › Lisboa");
    expect(tree.within(place, region.id)).toBe(true);
    expect(tree.within(place, other.id)).toBe(false);
    expect(tree.stats.get(region.id)).toEqual({ folders: 1, places: 1, covers: ["torre.png"] });
    expect(tree.destinations(region.id)).toEqual([{ id: other.id, label: other.name }]);
  });
  it("preserva o conteúdo quando a pasta superior muda ou deixa de existir", () => {
    const moved = mapTree([region, { ...country, folder: other.id }, city, place, other]);
    expect(moved.label(place.folder)).toBe("Nova África › Portugal › Lisboa");
    const removed = mapTree([city, place, country]);
    expect(removed.parent(country)).toBe("");
    expect(removed.label(place.folder)).toBe("Portugal › Lisboa");
    expect(removed.parent(place)).toBe(city.id);
  });
  it("mantém visível uma árvore circular inserida manualmente", () => {
    const tree = mapTree([city, country, { ...region, folder: city.id }]);
    expect(tree.parent(region)).toBe("");
    expect(tree.path(city.id)).toHaveLength(3);
  });
});
