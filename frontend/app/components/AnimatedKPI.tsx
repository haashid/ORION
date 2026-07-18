'use client';

import React, { useEffect, useState } from 'react';
import { motion, useAnimation, useInView } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface AnimatedKPIProps {
  label: string;
  value: string | number;
  unit?: string;
  trend?: number; // percentage change
  delay?: number;
  icon?: React.ReactNode;
}

export default function AnimatedKPI({ label, value, unit, trend, delay = 0, icon }: AnimatedKPIProps) {
  const controls = useAnimation();
  const ref = React.useRef(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const [displayValue, setDisplayValue] = useState(typeof value === 'number' ? 0 : value);

  useEffect(() => {
    if (inView) {
      controls.start('visible');
      
      // Animate number count up if it's a number
      if (typeof value === 'number') {
        let startTime: number;
        const duration = 1000;
        
        const animate = (time: number) => {
          if (!startTime) startTime = time;
          const progress = Math.min((time - startTime) / duration, 1);
          // easeOutExpo
          const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          
          setDisplayValue(Math.floor(easeProgress * value));
          
          if (progress < 1) {
            requestAnimationFrame(animate);
          } else {
            setDisplayValue(value);
          }
        };
        
        // Wait for the delay before starting the count
        setTimeout(() => {
          requestAnimationFrame(animate);
        }, delay * 1000);
      }
    }
  }, [inView, controls, value, delay]);

  const trendColor = trend && trend > 0 ? 'var(--orion-green)' : trend && trend < 0 ? 'var(--orion-red)' : 'var(--orion-text-muted)';
  const TrendIcon = trend && trend > 0 ? TrendingUp : trend && trend < 0 ? TrendingDown : Minus;

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={controls}
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.4, delay, ease: 'easeOut' } }
      }}
      className="glass-panel"
      style={{
        padding: '20px',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Glow effect on hover would be CSS, but we can add a static accent line */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: 'var(--orion-indigo)' }} />
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--orion-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </span>
        {icon && <div style={{ color: 'var(--orion-indigo)', opacity: 0.8 }}>{icon}</div>}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
        <span style={{ fontSize: 32, fontWeight: 700, color: 'var(--orion-text-primary)', fontFamily: 'var(--orion-font-display)' }}>
          {typeof value === 'number' ? displayValue.toLocaleString() : value}
        </span>
        {unit && <span style={{ fontSize: 14, color: 'var(--orion-text-muted)', fontWeight: 500 }}>{unit}</span>}
      </div>

      {trend !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
          <div style={{ 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: trend > 0 ? 'var(--orion-green-dim)' : trend < 0 ? 'var(--orion-red-dim)' : 'rgba(255,255,255,0.05)',
            padding: '4px', borderRadius: '50%', color: trendColor
          }}>
            <TrendIcon size={14} strokeWidth={2.5} />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: trendColor }}>
            {Math.abs(trend)}%
          </span>
          <span style={{ fontSize: 12, color: 'var(--orion-text-muted)' }}>vs last month</span>
        </div>
      )}
    </motion.div>
  );
}
