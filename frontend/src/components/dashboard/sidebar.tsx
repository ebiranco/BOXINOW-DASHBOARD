'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Box,
  ShoppingCart,
  Users,
  Megaphone,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Package,
  Radio,
  Phone,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Command Center', href: '/', icon: LayoutDashboard },
  { name: 'Fleet', href: '/boxes', icon: Box },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Drivers', href: '/drivers', icon: Users },
  { name: 'Advertising', href: '/advertisements', icon: Megaphone },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'LoRa Mesh', href: '/mesh', icon: Radio },
  { name: 'Voice Calls', href: '/calls', icon: Phone },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        'relative flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo area with glow effect */}
      <div className="flex h-16 items-center border-b border-sidebar-border px-4">
        <div className="relative">
          <Package className="h-8 w-8 text-boxinow-primary shrink-0" />
          <div className="absolute inset-0 blur-md bg-boxinow-primary/30 rounded-full" />
        </div>
        {!collapsed && (
          <div className="ml-3 flex flex-col">
            <span className="text-xl font-bold text-gradient">BOXINOW</span>
            <span className="text-[10px] text-boxinow-primary/60 tracking-widest uppercase">Command Center</span>
          </div>
        )}
      </div>

      {/* Navigation items */}
      <nav className="flex-1 space-y-1 p-2">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-boxinow-primary/20 text-boxinow-primary border border-boxinow-primary/30 glow-primary'
                  : 'text-gray-400 hover:bg-boxinow-card hover:text-white hover:border hover:border-transparent'
              )}
            >
              <item.icon
                className={cn(
                  'h-5 w-5 shrink-0 transition-colors',
                  isActive ? 'text-boxinow-primary' : 'text-gray-500 group-hover:text-boxinow-primary',
                  collapsed ? 'mx-auto' : ''
                )}
              />
              {!collapsed && <span className="ml-3">{item.name}</span>}
              {isActive && !collapsed && (
                <div className="ml-auto h-1.5 w-1.5 rounded-full bg-boxinow-primary animate-pulse-glow" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* System status indicator */}
      {!collapsed && (
        <div className="mx-3 mb-2 rounded-lg bg-boxinow-card/50 border border-boxinow-success/20 p-3">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-boxinow-success animate-pulse" />
            <span className="text-xs text-boxinow-success font-medium">System Online</span>
          </div>
          <div className="mt-1 text-[10px] text-gray-500">
            3 boxes active · 2 deliveries in progress
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <div className="border-t border-sidebar-border p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="w-full justify-center text-gray-400 hover:text-boxinow-primary hover:bg-boxinow-card"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  );
}
