"use client";

import React from "react";

export interface MedicalDNALoaderProps {
  /**
   * Width/Height bounding box size in pixels (default: 56px).
   * DNA icon scales with perfect aspect ratio.
   */
  size?: number;

  /**
   * Rotation duration in seconds (default: 2.4s).
   */
  speed?: number;

  /**
   * Primary loading label shown underneath the DNA animation.
   */
  text?: string;

  /**
   * Optional secondary subtitle / hint shown below text.
   */
  subtext?: string;

  /**
   * When true, renders a full-page centered overlay with theme-adaptive background.
   */
  fullPage?: boolean;

  /**
   * Visual presentation variant:
   * - 'primary': Standalone DNA loader with optional text.
   * - 'card': Centered inside an LMS card container with border and subtle elevation.
   * - 'minimal': Just the rotating DNA icon without any wrapping or padding.
   * - 'fullpage': Fixed full-screen backdrop overlay.
   */
  variant?: "primary" | "card" | "minimal" | "fullpage";

  /**
   * Additional custom CSS classes for the outer container.
   */
  className?: string;

  /**
   * Accessible text for screen readers (default: "Loading medical data").
   */
  ariaLabel?: string;
}

const RUNGS_COUNT = 8;
const Y_START = 8;
const Y_GAP = 8; // 8 levels from Y=8 to Y=64

export const MedicalDNALoader: React.FC<MedicalDNALoaderProps> = ({
  size = 56,
  speed = 2.4,
  text,
  subtext,
  fullPage = false,
  variant = "primary",
  className = "",
  ariaLabel = "Loading...",
}) => {
  const isFull = fullPage || variant === "fullpage";
  const isCard = variant === "card";
  const isMinimal = variant === "minimal";

  // Height proportional to 60:72 viewBox ratio
  const svgWidth = size;
  const svgHeight = Math.round(size * (72 / 60));

  const content = (
    <div
      role="status"
      aria-label={ariaLabel}
      aria-live="polite"
      className={`inline-flex flex-col items-center justify-center select-none ${
        isCard
          ? "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 shadow-2xs"
          : ""
      } ${className}`}
      style={
        {
          "--dna-speed": `${speed}s`,
        } as React.CSSProperties
      }
    >
      {/* Visual DNA Helix */}
      <div className="relative flex items-center justify-center">
        {/* Subtle Ambient Medical Glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-emerald-500/10 dark:bg-emerald-400/15 blur-xl pointer-events-none dna-ambient-glow"
          style={{ width: `${svgWidth * 1.2}px`, height: `${svgHeight * 1.1}px` }}
        />

        <svg
          viewBox="0 0 60 72"
          width={svgWidth}
          height={svgHeight}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="dna-helix-svg relative z-10 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            {/* Strand A Medical Emerald Gradient */}
            <linearGradient id="dna-grad-a" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#006c49" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>

            {/* Strand B Medical Cyan/Teal Gradient */}
            <linearGradient id="dna-grad-b" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>

            {/* Connecting Base Pair Hydrogen Bond Gradient */}
            <linearGradient id="dna-grad-rung" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#0d9488" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.75" />
            </linearGradient>
          </defs>

          {/* Render Base Pairs (Rungs & Symmetrical Nodes) */}
          {Array.from({ length: RUNGS_COUNT }).map((_, i) => {
            const y = Y_START + i * Y_GAP;
            // Harmonic delay per vertical tier
            const delaySec = -((i / RUNGS_COUNT) * speed).toFixed(3);
            const style = { animationDelay: `${delaySec}s` };

            return (
              <g key={`rung-${i}`}>
                {/* Connecting Hydrogen Bond Rung */}
                <line
                  x1="12"
                  y1={y}
                  x2="48"
                  y2={y}
                  stroke="url(#dna-grad-rung)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="dna-rung-connector"
                  style={style}
                />

                {/* Strand A Node (Primary Medical Emerald) */}
                <circle
                  cx="30"
                  cy={y}
                  r="3.6"
                  fill="url(#dna-grad-a)"
                  className="dna-node-strand-a"
                  style={style}
                />

                {/* Strand B Node (Complementary Medical Teal) */}
                <circle
                  cx="30"
                  cy={y}
                  r="3.6"
                  fill="url(#dna-grad-b)"
                  className="dna-node-strand-b"
                  style={style}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Optional Loading Typography */}
      {text && !isMinimal && (
        <div className="mt-3 text-center">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight">
            {text}
          </p>
        </div>
      )}

      {/* Screen Reader Semantic Announcement */}
      <span className="sr-only">{text || ariaLabel}</span>
    </div>
  );

  if (isFull) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#f8f9fa]/80 dark:bg-[#090d16]/80 backdrop-blur-md transition-colors animate-in fade-in duration-200">
        {content}
      </div>
    );
  }

  return content;
};

export default MedicalDNALoader;
