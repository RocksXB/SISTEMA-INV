import { describe, expect, it } from "vitest";
import { npcAccents } from "../../config/npcAccents";
import { npcAuraAccent } from "./divineAuraAccent";
import { divineAuraAccents, specialAuraAccents, entityAuraAccents, paintNpcOuter, paintNpcInner, paintOuter, paintInner } from "./divineAuraEngine.js";
import { isAnimatedNpcStatus, npcCardStatus, type AnimatedNpcStatus } from "./npcStatus";

const statuses = ["divindade", "corrompido", "entidade"] as const;

function recordedCanvas() {
  const trace: unknown[] = [];
  const properties: Record<PropertyKey, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(properties, {
    get(target, key) {
      if (Object.hasOwn(target, key)) return target[key];
      return (...args: unknown[]) => {
        trace.push([key, ...args]);
        if (key === "createLinearGradient" || key === "createRadialGradient") {
          return { addColorStop: (...stops: unknown[]) => trace.push(["addColorStop", ...stops]) };
        }
      };
    },
    set(target, key, value) {
      target[key] = value;
      trace.push(["set", key, typeof value === "object" ? "gradient" : value]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, trace };
}

describe("auras visuais dos status", () => {
  it("possui uma receita para cada cor registrada em todas as três famílias", () => {
    const colors = Object.keys(npcAccents).sort();
    expect([...divineAuraAccents].sort()).toEqual(colors);
    expect([...specialAuraAccents].sort()).toEqual(colors);
    expect([...entityAuraAccents].sort()).toEqual(colors);
    expect(new Set(specialAuraAccents).size).toBe(colors.length);
  });

  it("vincula automaticamente a aura à cor da ficha em cada status animado", () => {
    for (const status of statuses) {
      expect(isAnimatedNpcStatus(status)).toBe(true);
      for (const accent of Object.keys(npcAccents)) {
        expect(npcAuraAccent(status, accent)).toBe(accent);
      }
      expect(npcAuraAccent(status, undefined)).toBe("cyan");
      expect(npcAuraAccent(status, "cor-obsoleta")).toBe("cyan");
    }
  });

  it("não anima fichas comuns ou mortas e respeita o status explícito", () => {
    expect(npcAuraAccent(undefined, "gold")).toBeUndefined();
    expect(npcAuraAccent("morto", "gold")).toBeUndefined();
    expect(npcAuraAccent(npcCardStatus([["Status", "MORTO"]], "Divindades"), "rose")).toBeUndefined();
    expect(npcAuraAccent(npcCardStatus([], "Divindades"), "violet")).toBe("violet");
    expect(npcAuraAccent(npcCardStatus([["Status", "Corrompido"]], "Divindades"), "amber")).toBe("amber");
    expect(npcAuraAccent(npcCardStatus([["Status", "Entidade"]], "Divindades"), "silver")).toBe("silver");
  });

  it("executa todas as combinações de status e cor sem depender de imagens", () => {
    for (const status of statuses) {
      for (const accent of divineAuraAccents) {
        const { ctx, trace } = recordedCanvas();
        expect(() => paintNpcOuter(ctx, 320, 254, 42, 1.8, accent, status)).not.toThrow();
        expect(() => paintNpcInner(ctx, 320, 254, 1.8, accent, status)).not.toThrow();
        expect(trace.length).toBeGreaterThan(20);
      }
    }
  });

  it("anima todas as cores de Entidade com trajetórias distintas e movimento contínuo", () => {
    const recipes = new Set<string>();
    for (const accent of entityAuraAccents) {
      const first = recordedCanvas();
      const later = recordedCanvas();
      paintNpcOuter(first.ctx, 320, 254, 42, 0.7, accent, "entidade");
      paintNpcOuter(later.ctx, 320, 254, 42, 2.9, accent, "entidade");
      expect(later.trace).not.toEqual(first.trace);
      recipes.add(JSON.stringify(first.trace));
    }
    expect(recipes.size).toBe(entityAuraAccents.length);
  });

  it("anima as quatro novas cores de forma diferente em cada status", () => {
    for (const accent of ["black", "scarlet", "white", "orange"] as const) {
      const signatures = new Set<string>();
      for (const status of statuses) {
        const a = recordedCanvas();
        const b = recordedCanvas();
        paintNpcOuter(a.ctx, 320, 254, 42, 0.7, accent, status);
        paintNpcOuter(b.ctx, 320, 254, 42, 2.9, accent, status);
        expect(a.trace).not.toEqual(b.trace);
        signatures.add(JSON.stringify(a.trace));
      }
      expect(signatures.size).toBe(3);
    }
  });

  it("mantém a família divina original e diferencia comportamento dos novos status", () => {
    const original = recordedCanvas();
    paintOuter(original.ctx, 320, 254, 42, 1.8, "gold");
    paintInner(original.ctx, 320, 254, 1.8, "gold");
    function render(status: AnimatedNpcStatus) {
      const local = recordedCanvas();
      paintNpcOuter(local.ctx, 320, 254, 42, 1.8, "gold", status);
      paintNpcInner(local.ctx, 320, 254, 1.8, "gold", status);
      return local.trace;
    }
    expect(render("divindade")).toEqual(original.trace);
    expect(render("corrompido")).not.toEqual(render("entidade"));
    expect(render("corrompido")).not.toEqual(original.trace);
    expect(render("entidade")).not.toEqual(original.trace);
  });
});
