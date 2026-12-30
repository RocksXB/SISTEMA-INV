import type { NpcAccent } from "../../config/npcAccents";

/** One recipe per accent; the engine only draws decorative canvas layers. */
export const divineAuraAccents: readonly NpcAccent[];
export function paintOuter(ctx: CanvasRenderingContext2D, width: number, height: number, padding: number, time: number, theme: NpcAccent, intensity?: number): void;
export function paintInner(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, theme: NpcAccent, intensity?: number): void;
