import { useEffect, useRef } from "react";
import type { NpcAccent } from "../../config/npcAccents";
import { paintNpcInner, paintNpcOuter } from "./divineAuraEngine.js";
import type { AnimatedNpcStatus } from "./npcStatus";

type AuraJob = (time: number) => void;
const activeJobs = new Set<AuraJob>();
let scheduledFrame = 0;
let lastPaint = -Infinity;
let previousCost = 0;

function schedule() {
  if (!scheduledFrame && activeJobs.size && !document.hidden) {
    scheduledFrame = requestAnimationFrame(frame);
  }
}

function frame(now: number) {
  scheduledFrame = 0;
  if (!activeJobs.size || document.hidden) return;
  // A single loop per page. Crowded lists or slower devices use a 30 FPS budget.
  const interval = activeJobs.size > 10 || previousCost > 25 ? 1000 / 24 : activeJobs.size > 6 || previousCost > 13 ? 1000 / 30 : 1000 / 60;
  if (now - lastPaint >= interval - 1) {
    const start = performance.now();
    activeJobs.forEach((job) => job(now / 1000));
    previousCost = performance.now() - start;
    lastPaint = now;
  }
  schedule();
}

function setRunning(job: AuraJob, running: boolean) {
  if (running) activeJobs.add(job);
  else activeJobs.delete(job);
  if (!activeJobs.size || document.hidden) {
    if (scheduledFrame) cancelAnimationFrame(scheduledFrame);
    scheduledFrame = 0;
    lastPaint = -Infinity;
    previousCost = 0;
  } else schedule();
}

/** Decorative only; mounted for one of the three animated status families. */
export function DivineAura({ accent, status }: { accent: NpcAccent; status: AnimatedNpcStatus }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const card = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !card || !ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let size: { width: number; height: number; cw: number; ch: number; pad: number } | null = null;

    function measure() {
      if (!canvas || !card || !ctx) return;
      const bounds = card.getBoundingClientRect();
      const layer = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height || !layer.width || !layer.height) {
        size = null;
        return;
      }
      // A modest pixel ratio keeps memory and fill rate bounded on high-DPI screens.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.round(layer.width * ratio);
      const height = Math.round(layer.height * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      size = {
        width: bounds.width, height: bounds.height,
        cw: layer.width, ch: layer.height, pad: (layer.width - bounds.width) / 2,
      };
    }

    function paint(time: number) {
      if (!size || !ctx) return;
      const { width, height, cw, ch, pad } = size;
      ctx.clearRect(0, 0, cw, ch);
      // Outer trails and inner glow share one transparent canvas under the card contents.
      const intensity = status === "divindade" ? 1.05 : 1.12;
      paintNpcOuter(ctx, width, height, pad, time, accent, status, intensity);
      ctx.save();
      ctx.translate(pad, pad);
      paintNpcInner(ctx, width, height, time, accent, status, intensity);
      ctx.restore();
    }

    function sync() {
      const onScreen = visible && !document.hidden;
      if (onScreen) {
        measure();
        paint(motion.matches ? 0 : performance.now() / 1000);
      } else {
        // Off-screen canvases keep no full-size backing buffer.
        size = null;
        if (canvas && canvas.width !== 1) canvas.width = 1;
        if (canvas && canvas.height !== 1) canvas.height = 1;
      }
      setRunning(paint, onScreen && !motion.matches);
    }

    const visibility = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        sync();
      },
      { rootMargin: "0px" },
    ) : null;
    if (visibility) visibility.observe(card);
    else visible = true;

    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      if (!visible || document.hidden) return;
      measure();
      paint(motion.matches ? 0 : performance.now() / 1000);
    }) : null;
    resize?.observe(card);
    const onResize = () => {
      if (!visible || document.hidden) return;
      measure();
      paint(motion.matches ? 0 : performance.now() / 1000);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    sync();

    return () => {
      setRunning(paint, false);
      visibility?.disconnect();
      resize?.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      // Release the backing buffer when a card leaves the DOM.
      canvas.width = 1;
      canvas.height = 1;
    };
  }, [accent, status]);

  return <canvas ref={canvasRef} className="npc-divine-aura" aria-hidden="true" />;
}
