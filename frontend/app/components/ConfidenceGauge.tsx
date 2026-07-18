'use client';
import React from 'react';

interface Props {
  score: number; // 0.0 to 1.0
  size?: number;
  showLabel?: boolean;
}

export default function ConfidenceGauge({ score, size = 18, showLabel = true }: Props) {
  const strokeWidth = Math.max(2, size * 0.15);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // For an arc gauge, we use a 3/4 circle.
  const arcLength = circumference * 0.75; 
  const dashOffset = arcLength - (score * arcLength);

  let color = 'var(--orion-flagged)';
  if (score >= 0.7) color = 'var(--orion-green)';
  else if (score >= 0.4) color = 'var(--orion-data-gold)';

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} title={`Confidence: ${(score * 100).toFixed(0)}%`}>
      <div style={{ position: 'relative', width: size, height: size, display: 'flex' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
          <circle 
            cx={size/2} cy={size/2} r={radius} 
            stroke="var(--orion-border)" 
            strokeWidth={strokeWidth} 
            fill="none" 
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round" 
          />
          <circle 
            cx={size/2} cy={size/2} r={radius} 
            stroke={color} 
            strokeWidth={strokeWidth} 
            fill="none" 
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round" 
            style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s' }} 
          />
        </svg>
      </div>
      {showLabel && (
        <span style={{ fontSize: Math.max(10, size * 0.65), fontWeight: 700, color, fontFamily: 'var(--orion-font-mono)', lineHeight: 1 }}>
          {(score * 100).toFixed(0)}%
        </span>
      )}
    </div>
  );
}
