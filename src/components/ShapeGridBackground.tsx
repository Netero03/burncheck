"use client";

import { useSyncExternalStore } from "react";
import ShapeGrid from "@/components/ShapeGrid";

const THEME_CHANGE_EVENT = "burncheck-theme-change";

function subscribeToTheme(callback: () => void) {
  document.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => document.removeEventListener(THEME_CHANGE_EVENT, callback);
}

function getThemeSnapshot() {
  return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
  return false;
}

export function ShapeGridBackground() {
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const lineColor = isDark
    ? "rgba(242, 104, 108, 0.05)"
    : "rgba(157, 2, 8, 0.04)";
  const hoverColor = isDark
    ? "rgba(242, 104, 108, 0.65)"
    : "rgba(157, 2, 8, 0.65)";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    >
      <ShapeGrid
        className="h-full w-full"
        shape="square"
        cellSize={52}
        lineWidth={0.8}
        direction="diagonal"
        speed={0.12}
        lineColor={lineColor}
        hoverColor={hoverColor}
        hoverFillColor={hoverColor}
        fillOpacity={0.03}
        rainbow={false}
        tiltX={18}
        radius={1.8}
        trail={0.75}
        glow={0.18}
        fade={0.25}
        clickCascade={false}
        intro={false}
        opacity={0.75}
        dpr={1.5}
      />
    </div>
  );
}
