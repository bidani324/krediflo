"use client";

import { useEffect, useRef } from "react";
import createGlobe, { type COBEOptions } from "cobe";
import { cn } from "@/lib/utils";

const MOVEMENT_DAMPING = 1400;

/**
 * Default Magic UI–style globe configuration tuned to Krediflo's palette
 * with glowing arcs linking India's major financial hubs.
 */
export const GLOBE_CONFIG: COBEOptions = {
  width: 800,
  height: 800,
  phi: 4.35, // Opens centered on India
  theta: 0.28,
  dark: 1,
  diffuse: 1.15,
  mapSamples: 16000,
  mapBrightness: 5.5,
  baseColor: [0.06, 0.14, 0.26],
  markerColor: [0.13, 0.83, 0.93], // cyan-400
  glowColor: [0.08, 0.35, 0.58],
  arcColor: [0.22, 0.74, 0.97],
  arcWidth: 0.55,
  arcHeight: 0.22,
  devicePixelRatio: 2,
  opacity: 0.95,
  markers: [
    { location: [28.6139, 77.209], size: 0.085, id: "delhi" },       // New Delhi HQ
    { location: [19.076, 72.8777], size: 0.075, id: "mumbai" },      // Mumbai
    { location: [12.9716, 77.5946], size: 0.065, id: "bengaluru" },  // Bengaluru
    { location: [17.385, 78.4867], size: 0.06, id: "hyderabad" },    // Hyderabad
    { location: [13.0827, 80.2707], size: 0.055, id: "chennai" },    // Chennai
    { location: [18.5204, 73.8567], size: 0.05, id: "pune" },        // Pune
    { location: [23.0225, 72.5714], size: 0.05, id: "ahmedabad" },   // Ahmedabad
    { location: [22.5726, 88.3639], size: 0.055, id: "kolkata" },    // Kolkata
    { location: [26.9124, 75.7873], size: 0.045, id: "jaipur" },     // Jaipur
  ],
  arcs: [
    { from: [28.6139, 77.209], to: [19.076, 72.8777] },
    { from: [28.6139, 77.209], to: [12.9716, 77.5946] },
    { from: [28.6139, 77.209], to: [17.385, 78.4867] },
    { from: [28.6139, 77.209], to: [22.5726, 88.3639] },
    { from: [28.6139, 77.209], to: [23.0225, 72.5714] },
    { from: [19.076, 72.8777], to: [13.0827, 80.2707] },
    { from: [19.076, 72.8777], to: [18.5204, 73.8567] },
    { from: [12.9716, 77.5946], to: [13.0827, 80.2707] },
  ],
};

export function Globe({
  className,
  config = GLOBE_CONFIG,
}: {
  className?: string;
  config?: COBEOptions;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerInteracting = useRef<number | null>(null);
  const pointerInteractionMovement = useRef(0);
  const rotationRef = useRef(0);
  const phiRef = useRef(config.phi);

  const updatePointerInteraction = (value: number | null) => {
    pointerInteracting.current = value;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = value !== null ? "grabbing" : "grab";
    }
  };

  const updateMovement = (clientX: number) => {
    if (pointerInteracting.current !== null) {
      const delta = clientX - pointerInteracting.current;
      pointerInteractionMovement.current = delta;
      rotationRef.current += delta / MOVEMENT_DAMPING;
      pointerInteracting.current = clientX;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let width = canvas.offsetWidth || 400;
    let rafId = 0;

    const handleResize = () => {
      if (!canvasRef.current) return;
      width = canvasRef.current.offsetWidth || 400;
    };

    window.addEventListener("resize", handleResize);
    handleResize();

    let globe: ReturnType<typeof createGlobe> | null = null;
    try {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      globe = createGlobe(canvas, {
        ...config,
        devicePixelRatio: dpr,
        width: width * dpr,
        height: width * dpr,
      });

      const animate = () => {
        if (!pointerInteracting.current) {
          phiRef.current += 0.0028;
        }
        // Smooth damping back toward user's dragged angle
        globe?.update({
          phi: phiRef.current + rotationRef.current,
          width: width * dpr,
          height: width * dpr,
        });
        rafId = requestAnimationFrame(animate);
      };

      canvas.style.opacity = "1";
      rafId = requestAnimationFrame(animate);
    } catch {
      // Gracefully skip if WebGL is unavailable in headless/older browsers
      canvas.style.opacity = "0";
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      globe?.destroy();
    };
  }, [config]);

  return (
    <div
      className={cn(
        "relative mx-auto aspect-square w-full max-w-[520px] select-none",
        className,
      )}
    >
      <canvas
        className="size-full opacity-0 transition-opacity duration-700 [contain:layout_paint_size] cursor-grab"
        ref={canvasRef}
        onPointerDown={(e) => {
          updatePointerInteraction(e.clientX);
        }}
        onPointerUp={() => updatePointerInteraction(null)}
        onPointerOut={() => updatePointerInteraction(null)}
        onPointerLeave={() => updatePointerInteraction(null)}
        onPointerMove={(e) => updateMovement(e.clientX)}
        onTouchMove={(e) =>
          e.touches[0] && updateMovement(e.touches[0].clientX)
        }
        aria-label="Interactive globe showing Krediflo's lending network across India"
      />
    </div>
  );
}
