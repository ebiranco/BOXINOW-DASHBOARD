import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, pattern: string = 'MMM dd, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, pattern);
}

export function formatRelativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatCurrency(amount: number, currency: string = 'IDR'): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

// DESIGN.md color-matched box status colors
export function generateBoxColor(status: string): string {
  const colors: Record<string, string> = {
    active: '#00FF84',     // Success green
    idle: '#FFB800',       // Warning yellow
    offline: '#FF4D4D',    // Danger red
    maintenance: '#00D4FF', // Primary cyan
    alert: '#FF4D4D',      // Danger red
  };
  return colors[status] || '#6B7280';
}

export function generateBoxMarkerHtml(status: string, label: string): string {
  const color = generateBoxColor(status);
  const glowColor = `${color}66`; // 40% opacity for glow
  return `
    <div style="
      position: relative;
      width: 36px; height: 36px;
    ">
      <div style="
        position: absolute;
        inset: -4px;
        background: ${glowColor};
        border-radius: 50%;
        filter: blur(8px);
        animation: pulse 2s infinite;
      "></div>
      <div style="
        position: relative;
        width: 36px; height: 36px;
        background: linear-gradient(135deg, ${color}, ${color}cc);
        border: 2px solid ${color};
        border-radius: 50%;
        box-shadow: 0 0 15px ${glowColor}, 0 4px 12px rgba(0,0,0,0.4);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s;
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="white" style="filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3));">
          <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
        </svg>
      </div>
    </div>
    <div style="
      margin-top: 6px;
      font-size: 10px;
      font-weight: 700;
      color: white;
      text-align: center;
      text-shadow: 0 1px 3px rgba(0,0,0,0.6);
      white-space: nowrap;
      letter-spacing: 0.5px;
    ">${label}</div>
  `;
}

// DESIGN.md color-matched status badges
export function getStatusBadgeColor(status: string): string {
  const colors: Record<string, string> = {
    active: 'bg-boxinow-success/10 text-boxinow-success border-boxinow-success/20',
    idle: 'bg-boxinow-warning/10 text-boxinow-warning border-boxinow-warning/20',
    offline: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    maintenance: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
    alert: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    pending: 'bg-boxinow-warning/10 text-boxinow-warning border-boxinow-warning/20',
    assigned: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
    picked_up: 'bg-boxinow-secondary/10 text-boxinow-secondary border-boxinow-secondary/20',
    in_transit: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
    delivered: 'bg-boxinow-success/10 text-boxinow-success border-boxinow-success/20',
    failed: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    planned: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
    completed: 'bg-boxinow-success/10 text-boxinow-success border-boxinow-success/20',
    cancelled: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    ringing: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
    ended: 'bg-boxinow-card text-gray-400 border-boxinow-card',
    missed: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    rejected: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
    paused: 'bg-boxinow-warning/10 text-boxinow-warning border-boxinow-warning/20',
    expired: 'bg-boxinow-card text-gray-400 border-boxinow-card',
    draft: 'bg-boxinow-card text-gray-400 border-boxinow-card',
  };
  return colors[status] || 'bg-boxinow-card text-gray-400 border-boxinow-card';
}
