import { describe, expect, it } from "vitest";
import { isAnimatedNpcStatus, npcCardStatus, npcStatusLabels, specialStatus } from "./npcStatus";

describe("status visual de Aparições", () => {
  it("reconhece fichas antigas sem reescrever seu conteúdo", () => {
    expect(specialStatus("[MORTO 15/06/2227]")).toBe("morto");
    expect(specialStatus("Falecida")).toBe("morto");
    expect(specialStatus("Não está morto")).toBeUndefined();
  });

  it("reconhece os novos status sem confundi-los com divindade ou morte", () => {
    expect(specialStatus("CORROMPIDO")).toBe("corrompido");
    expect(specialStatus("[Corrompida desde 2227]")).toBe("corrompido");
    expect(specialStatus("Entidade")).toBe("entidade");
    expect(specialStatus("Não é uma entidade")).toBeUndefined();
    expect(specialStatus("entidades")).toBeUndefined();
    for (const [status, label] of Object.entries(npcStatusLabels)) {
      expect(specialStatus(label)).toBe(status);
    }
    expect(isAnimatedNpcStatus("morto")).toBe(false);
    expect(isAnimatedNpcStatus(undefined)).toBe(false);
  });

  it("prioriza Corrompido e Entidade sobre o tópico de Divindades", () => {
    expect(npcCardStatus([["Status", "Corrompido"]], "Divindades")).toBe("corrompido");
    expect(npcCardStatus([["Status", "Entidade"]], "Divindades")).toBe("entidade");
    expect(npcCardStatus([["Tipo", "Entidade"]], "Outros")).toBeUndefined();
    expect(npcCardStatus([["Domínio", "Corrompido"]], "Outros")).toBeUndefined();
  });

  it("aplica o visual divino por ficha ou tópico e prioriza o status da ficha", () => {
    expect(npcCardStatus([["Status", "Divindade"]], "Nova Europa")).toBe("divindade");
    expect(npcCardStatus([], "Panteão das Divindades")).toBe("divindade");
    expect(npcCardStatus([["Status", "MORTO"]], "Divindades")).toBe("morto");
    expect(npcCardStatus([["Tipo", "Divindade"]], "Nova África")).toBeUndefined();
  });
});
