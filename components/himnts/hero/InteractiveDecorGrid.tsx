"use client";

import { useEffect, useRef } from "react";

interface InteractiveDecorGridProps {
  accentHex?: string;
}

interface FloatingNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  shape: "square" | "circle" | "diamond";
  phase: number;
  tint: string;
}

/**
 * ReactBits-inspired interactive architectural grid + ambient celebration node field.
 * Renders crisp Swiss grid cells that illuminate around the user's cursor alongside
 * subtle drifting geometric nodes representing balloon clusters & light filaments.
 */
export function InteractiveDecorGrid({
  accentHex = "#FF4D00",
}: InteractiveDecorGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    const cellSize = 44;
    let offsetX = 0;
    let offsetY = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    const hoveredCells = new Map<string, number>();

    const nodes: FloatingNode[] = [];
    const palette = [accentHex, "#111111", "#D97706", "#E11D48"];

    const initNodes = (w: number, h: number) => {
      nodes.length = 0;
      const count = Math.min(26, Math.max(12, Math.floor((w * h) / 28000)));
      const shapes: FloatingNode["shape"][] = ["circle", "square", "diamond"];
      for (let i = 0; i < count; i += 1) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -0.15 - Math.random() * 0.25,
          size: 3 + Math.random() * 4.5,
          shape: shapes[i % shapes.length],
          phase: Math.random() * Math.PI * 2,
          tint: palette[i % palette.length],
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes(width, height);
    };

    resize();
    const resizeObserver = new ResizeObserver(() => resize());
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;

        const col = Math.floor((x + (offsetX % cellSize)) / cellSize);
        const row = Math.floor((y + (offsetY % cellSize)) / cellSize);
        hoveredCells.set(`${col}:${row}`, 1);
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    let rafId = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        offsetX = (offsetX + 0.18) % cellSize;
        offsetY = (offsetY + 0.12) % cellSize;
      }

      const startX = -(offsetX % cellSize);
      const startY = -(offsetY % cellSize);

      // 1. Subtle architectural grid lines & cursor-illuminated squares (ReactBits Squares pattern)
      ctx.lineWidth = 1;
      for (let x = startX, col = 0; x < width + cellSize; x += cellSize, col += 1) {
        for (let y = startY, row = 0; y < height + cellSize; y += cellSize, row += 1) {
          const key = `${col}:${row}`;
          const heat = hoveredCells.get(key) || 0;

          if (heat > 0.01) {
            ctx.fillStyle = accentHex;
            ctx.globalAlpha = heat * 0.16;
            ctx.fillRect(x, y, cellSize, cellSize);
            hoveredCells.set(key, heat * 0.92);
          } else if (heat > 0) {
            hoveredCells.delete(key);
          }

          ctx.globalAlpha = 0.065;
          ctx.strokeStyle = "#111111";
          ctx.strokeRect(x + 0.5, y + 0.5, cellSize, cellSize);
        }
      }

      // 2. Ambient cursor radial spotlight glow
      if (pointer.active) {
        const grad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          4,
          pointer.x,
          pointer.y,
          170
        );
        grad.addColorStop(0, `${accentHex}1F`);
        grad.addColorStop(1, `${accentHex}00`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // 3. Ambient celebratory geometric nodes (representing balloons, candles, & light prisms)
      for (const node of nodes) {
        if (!prefersReducedMotion) {
          node.phase += 0.025;
          node.x += node.vx + Math.sin(node.phase) * 0.18;
          node.y += node.vy;

          // Subtle magnetic repulsion from pointer
          if (pointer.active) {
            const dx = node.x - pointer.x;
            const dy = node.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 14000 && distSq > 4) {
              const dist = Math.sqrt(distSq);
              const force = ((120 - dist) / 120) * 1.1;
              node.x += (dx / dist) * force;
              node.y += (dy / dist) * force;
            }
          }

          if (node.y < -12) {
            node.y = height + 12;
            node.x = Math.random() * width;
          }
          if (node.x < -12) node.x = width + 12;
          if (node.x > width + 12) node.x = -12;
        }

        ctx.globalAlpha = node.tint === "#111111" ? 0.14 : 0.24;
        ctx.fillStyle = node.tint;

        if (node.shape === "circle") {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (node.shape === "diamond") {
          ctx.save();
          ctx.translate(node.x, node.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-node.size * 0.45, -node.size * 0.45, node.size * 0.9, node.size * 0.9);
          ctx.restore();
        } else {
          ctx.fillRect(
            node.x - node.size * 0.45,
            node.y - node.size * 0.45,
            node.size * 0.9,
            node.size * 0.9
          );
        }
      }

      ctx.globalAlpha = 1;
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [accentHex]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
