import type { NpcAccent } from "../../config/npcAccents";
import type { AnimatedNpcStatus } from "./npcStatus";

/** One recipe per accent and animated status. The engine draws decorative canvas layers only. */
export const divineAuraAccents: readonly NpcAccent[];
export const specialAuraAccents: readonly NpcAccent[];
export const entityAuraAccents: readonly NpcAccent[];
export function paintOuter(ctx: CanvasRenderingContext2D, width: number, height: number, padding: number, time: number, theme: NpcAccent, intensity?: number): void;
export function paintInner(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, theme: NpcAccent, intensity?: number): void;
export function paintNpcOuter(ctx: CanvasRenderingContext2D, width: number, height: number, padding: number, time: number, theme: NpcAccent, status: AnimatedNpcStatus, intensity?: number): void;
export function paintNpcInner(ctx: CanvasRenderingContext2D, width: number, height: number, time: number, theme: NpcAccent, status: AnimatedNpcStatus, intensity?: number): void;
