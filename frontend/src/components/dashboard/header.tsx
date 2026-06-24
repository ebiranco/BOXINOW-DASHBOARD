'use client';

import React from 'react';
import { Search, Bell, Command, Wifi, Activity } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useDashboardStore } from '@/store/dashboard-store';
import { useRealtimeStore } from '@/store/realtime-store';

export function Header() {
  const { searchQuery, setSearchQuery } = useDashboardStore();
  const { notifications, markNotificationRead } = useRealtimeStore();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="flex h-16 items-center justify-between border-b border-boxinow-card bg-boxinow-panel/80 backdrop-blur-sm px-6">
      {/* Left: Search */}
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <div className="relative w-full group">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 group-focus-within:text-boxinow-primary transition-colors" />
          <Input
            placeholder="Search boxes, orders, drivers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-boxinow-card/50 border-boxinow-card focus:border-boxinow-primary focus:ring-boxinow-primary/20 transition-all"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-500 bg-boxinow-panel px-1.5 py-0.5 rounded border border-boxinow-card">
            <Command className="h-3 w-3 inline" />
          </kbd>
        </div>
      </div>

      {/* Right: Status indicators + Notifications + Profile */}
      <div className="flex items-center gap-3">
        {/* System status indicators */}
        <div className="hidden md:flex items-center gap-4 mr-2">
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <Wifi className="h-3.5 w-3.5 text-boxinow-success" />
            <span>MQTT</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <Activity className="h-3.5 w-3.5 text-boxinow-primary animate-pulse" />
            <span>Realtime</span>
          </div>
        </div>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative hover:bg-boxinow-card">
              <Bell className="h-5 w-5 text-gray-400 hover:text-boxinow-primary transition-colors" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] bg-boxinow-danger text-white border-2 border-boxinow-panel">
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-boxinow-panel border-boxinow-card">
            <DropdownMenuLabel className="text-boxinow-primary">Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-boxinow-card" />
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500">
                No notifications
              </div>
            ) : (
              notifications.slice(0, 10).map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  onClick={() => markNotificationRead(notification.id)}
                  className="flex flex-col items-start gap-1 p-3 hover:bg-boxinow-card cursor-pointer"
                >
                  <div className="flex items-center gap-2 w-full">
                    <Badge
                      variant={
                        notification.type === 'error'
                          ? 'destructive'
                          : notification.type === 'warning'
                          ? 'warning'
                          : notification.type === 'success'
                          ? 'success'
                          : 'secondary'
                      }
                      className="text-[10px]"
                    >
                      {notification.type}
                    </Badge>
                    <span className="text-xs text-gray-500 ml-auto">
                      {new Date(notification.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <span className="font-medium text-sm">{notification.title}</span>
                  <span className="text-xs text-gray-400">{notification.message}</span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:bg-boxinow-card">
              <Avatar className="h-10 w-10 border-2 border-boxinow-primary/30">
                <AvatarImage src="/avatars/admin.png" alt="Admin" />
                <AvatarFallback className="bg-boxinow-card text-boxinow-primary">AD</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-boxinow-panel border-boxinow-card">
            <DropdownMenuLabel className="text-boxinow-primary">Command Access</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-boxinow-card" />
            <DropdownMenuItem className="hover:bg-boxinow-card cursor-pointer">Profile</DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-boxinow-card cursor-pointer">Settings</DropdownMenuItem>
            <DropdownMenuItem className="hover:bg-boxinow-card cursor-pointer">System Logs</DropdownMenuItem>
            <DropdownMenuSeparator className="bg-boxinow-card" />
            <DropdownMenuItem className="text-boxinow-danger hover:bg-boxinow-danger/10 cursor-pointer">Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
