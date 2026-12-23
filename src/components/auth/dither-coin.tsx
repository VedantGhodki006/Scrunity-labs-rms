"use client";

import { cn } from "cn";
import { animate, cancelFrame, frame, motionValue, springValue, useReducedMotion, type FrameData } from "motion/react";
import { useEffect, useRef } from "react";
import { EASE_OUT } from "@/lib/motion";
import { createCoinScene } from "./coin-scene";

/** CSS pixels per dither cell. */
const CELL = 4;
const CELL_SMALL = 2;
/** Dither reads better a little below full frame rate, and costs half as much. */
const FRAME_MS = 1000 / 30;
const TURN_SECONDS = 9;
const RESTING_ANGLE = 0.45;

/** Decorative. The light follows the pointer, and a press spins the coin. */
export function DitherCoin({ className }: { className?: string }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const panel = panelRef.current;
    const canvas = canvasRef.current;
    if (!panel || !canvas) return;

    const scene = createCoinScene(canvas);
    const reveal = motionValue(reducedMotion ? 1 : 0);
    const spin = motionValue(0);
    const targetX = motionValue(-0.5);
    const targetY = motionValue(-0.4);
    const lightX = springValue(targetX, { stiffness: 60, damping: 18 });
    const lightY = springValue(targetY, { stiffness: 60, damping: 18 });
    let elapsed = 0;

    const draw = () =>
      scene.render({
        time: elapsed,
        angle: RESTING_ANGLE + (elapsed / TURN_SECONDS) * Math.PI * 2 + spin.get(),
        lightX: lightX.get(),
        lightY: lightY.get(),
        reveal: reveal.get(),
      });

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const cell = height < 320 ? CELL_SMALL : CELL;
      const columns = Math.ceil(width / cell);
      const rows = Math.ceil(height / cell);
      scene.resize(columns, rows);
      canvas.style.width = `${columns * cell}px`;
      canvas.style.height = `${rows * cell}px`;
      draw();
    });
    observer.observe(panel);
    if (reducedMotion) return () => observer.disconnect();

    let sinceDraw = 0;
    const tick = ({ delta }: FrameData) => {
      elapsed += delta / 1000;
      sinceDraw += delta;
      if (sinceDraw < FRAME_MS - 1) return;
      sinceDraw = 0;
      draw();
    };
    frame.render(tick, true);
    const intro = animate(reveal, 1, { duration: 1.6, ease: EASE_OUT });

    const follow = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = panel.getBoundingClientRect();
      targetX.set(Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1)));
      targetY.set(Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1)));
    };
    let turns = 0;
    let flick: ReturnType<typeof animate> | undefined;
    const press = () => {
      turns += 1;
      flick = animate(spin, turns * Math.PI * 2, { type: "spring", stiffness: 40, damping: 11 });
    };
    window.addEventListener("pointermove", follow, { passive: true });
    panel.addEventListener("pointerdown", press);

    return () => {
      observer.disconnect();
      cancelFrame(tick);
      intro.stop();
      flick?.stop();
      lightX.destroy();
      lightY.destroy();
      window.removeEventListener("pointermove", follow);
      panel.removeEventListener("pointerdown", press);
    };
  }, [reducedMotion]);

  return (
    <div ref={panelRef} aria-hidden className={cn("relative shrink-0 overflow-hidden bg-brand", className)}>
      <canvas ref={canvasRef} className="absolute top-0 left-0 max-w-none [image-rendering:pixelated]" />
    </div>
  );
}
