import type { Config } from "tailwindcss";
import { COLORS } from "./lib/theme-defaults";
const colors = Object.fromEntries(COLORS.map((c) => [c.key, `rgb(var(--c-${c.key}) / <alpha-value>)`]));
const fs = (size: number, lh: number, ls: string, w: string): [string, { lineHeight: string; letterSpacing: string; fontWeight: string }] =>
  [`calc(${size}px * var(--text-scale, 1))`, { lineHeight: `calc(${lh}px * var(--text-scale, 1) * var(--lh, 1))`, letterSpacing: ls, fontWeight: w }];
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors,
    borderRadius: { sm: "8px", DEFAULT: "8px", md: "8px", lg: "14px", full: "9999px" },
    spacing: { "gutter-xs": "4px", "gutter-sm": "8px", "gutter-md": "16px", "gutter-lg": "24px", "gutter-xl": "32px", section: "clamp(52px, 7vw, 92px)", "page-margin": "32px" },
    fontFamily: {
      display: ["var(--f-heading)"], headline: ["var(--f-heading)"], title: ["var(--f-body)"],
      body: ["var(--f-body)"], label: ["var(--f-body)"], mono: ["var(--f-mono)"],
    },
    fontSize: {
      "display-lg": fs(56, 62, "-0.5px", "500"), "display-lg-mobile": fs(32, 38, "-0.25px", "500"),
      "display-md": fs(44, 50, "-0.25px", "500"), "display-md-mobile": fs(28, 34, "0px", "500"),
      "headline-lg": fs(36, 42, "-0.25px", "600"), "headline-lg-mobile": fs(24, 30, "0px", "600"),
      "headline-md": fs(28, 34, "0px", "600"), "headline-sm": fs(22, 28, "0px", "600"),
      "title-lg": fs(18, 26, "0.1px", "700"), "title-md": fs(16, 24, "0.15px", "700"),
      "body-lg": fs(16, 26, "0.15px", "400"), "body-md": fs(14, 22, "0.15px", "400"), "body-sm": fs(12, 18, "0.2px", "400"),
      "label-lg": fs(13, 18, "0.8px", "700"), "label-md": fs(12, 16, "0.6px", "700"), "label-sm": fs(11, 14, "0.5px", "700"),
      "mono-sm": fs(12, 18, "0px", "400"),
    },
    transitionDuration: { "state-change": "150ms", "surface-enter": "300ms" },
  } },
} satisfies Config;
