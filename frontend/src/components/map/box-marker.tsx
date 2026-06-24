'use client';

import React from 'react';
import { generateBoxColor } from '@/lib/utils';
import type { Box } from '@/types';

interface BoxMarkerProps {
  box: Box;
  onClick?: () => void;
}

export function BoxMarker({ box, onClick }: BoxMarkerProps) {
  const color = generateBoxColor(box.status);

  return (
    <div
      onClick={onClick}
      className="cursor-pointer transition-transform hover:scale-110"
      style={{ width: 40, height: 50 }}
    >
      <svg width="40" height="50" viewBox="0 0 40 50">
        <defs>
          <filter id={`glow-${box.id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id={`grad-${box.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <path
          d="M20 0 C8.95 0 0 8.95 0 20 C0 35 20 50 20 50 C20 50 40 35 40 20 C40 8.95 31.05 0 20 0Z"
          fill={`url(#grad-${box.id})`}
          filter={`url(#glow-${box.id})`}
          stroke={color}
          strokeWidth="1"
        />
        <circle cx="20" cy="20" r="10" fill="#07111F" opacity="0.8" />
        <text x="20" y="24" textAnchor="middle" fontSize="10" fontWeight="bold" fill={color}>
          {box.battery_level}
        </text>
      </svg>
      <div
        className="text-center text-[10px] font-bold drop-shadow-lg -mt-1 tracking-wider"
        style={{ color }}
      >
        {box.name}
      </div>
    </div>
  );
}
