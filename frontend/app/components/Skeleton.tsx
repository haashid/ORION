/**
 * Skeleton loading placeholder component.
 * Usage: <Skeleton width="100%" height={40} radius={8} />
 *        <Skeleton variant="text" lines={3} />
 *        <Skeleton variant="card" />
 */
import React from "react";

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number;
  variant?: "rect" | "text" | "card" | "circle";
  lines?: number;
  style?: React.CSSProperties;
}

const BASE: React.CSSProperties = {
  background: "linear-gradient(90deg, var(--orion-border) 25%, rgba(71,85,105,0.7) 50%, var(--orion-border) 75%)",
  backgroundSize: "200% 100%",
  animation: "skeletonShimmer 1.5s infinite linear",
  borderRadius: 6,
};

export default function Skeleton({
  width = "100%",
  height = 16,
  radius = 6,
  variant = "rect",
  lines = 3,
  style,
}: SkeletonProps) {
  if (variant === "circle") {
    return (
      <div
        aria-hidden="true"
        style={{
          ...BASE,
          width,
          height: width,
          borderRadius: "50%",
          ...style,
        }}
      />
    );
  }

  if (variant === "text") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8, ...style }}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            aria-hidden="true"
            style={{
              ...BASE,
              width: i === lines - 1 ? "65%" : "100%",
              height: 14,
              borderRadius: 4,
            }}
          />
        ))}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        aria-hidden="true"
        style={{
          padding: "20px",
          borderRadius: 12,
          border: "1px solid var(--orion-border)",
          background: "var(--orion-bg-input)",
          backdropFilter: "blur(16px)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
          ...style,
        }}
      >
        <div style={{ ...BASE, height: 14, width: "40%", borderRadius: 4 }} aria-hidden="true" />
        <div style={{ ...BASE, height: 32, borderRadius: 6 }} aria-hidden="true" />
        <div style={{ ...BASE, height: 12, width: "60%", borderRadius: 4 }} aria-hidden="true" />
      </div>
    );
  }

  // default rect
  return (
    <div
      aria-hidden="true"
      style={{
        ...BASE,
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}
