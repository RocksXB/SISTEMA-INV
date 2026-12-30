import { describe, expect, it } from "vitest";
import { npcAccents } from "../../config/npcAccents";
import { divineAuraAccent } from "./divineAuraAccent";
import { divineAuraAccents } from "./divineAuraEngine.js";
import { npcCardStatus } from "./npcStatus";

describe("aura visual de divindades", () => {
  it("possui uma receita para cada cor registrada, sem chaves duplicadas", () => {
    expect([...divineAuraAccents].sort()).toEqual(Object.keys(npcAccents).sort());
    expect(new Set(divineAuraAccents).size).toBe(Object.keys(npcAccents).length);
  });

  it("vincula automaticamente a aura à cor de cada ficha divina", () => {
    for (const accent of Object.keys(npcAccents)) {
      expect(divineAuraAccent("divindade", accent)).toBe(accent);
    }
    expect(divineAuraAccent("divindade", undefined)).toBe("cyan");
    expect(divineAuraAccent("divindade", "cor-obsoleta")).toBe("cyan");
  });

  it("não anima fichas comuns ou mortas e preserva tópicos divinos legados", () => {
    expect(divineAuraAccent(undefined, "gold")).toBeUndefined();
    expect(divineAuraAccent("morto", "gold")).toBeUndefined();
    expect(divineAuraAccent(npcCardStatus([["Status", "MORTO"]], "Divindades"), "rose")).toBeUndefined();
    expect(divineAuraAccent(npcCardStatus([], "Divindades"), "violet")).toBe("violet");
    expect(divineAuraAccent(npcCardStatus([["Status", "Divindade"]], "Outro tópico"), "amber")).toBe("amber");
  });
});
