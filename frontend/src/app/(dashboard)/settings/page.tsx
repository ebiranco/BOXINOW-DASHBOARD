'use client';

import React from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Bell, Shield, Settings as SettingsIcon } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="flex h-screen overflow-hidden bg-boxinow-bg">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="space-y-6 max-w-3xl">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <span className="text-gradient">System Settings</span>
              </h1>
              <p className="text-gray-400 text-sm mt-1">
                Configure your account and system preferences
              </p>
            </div>

            <Card className="glass-card">
              <CardHeader className="border-b border-boxinow-card/50 pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
                    <User className="h-4 w-4 text-boxinow-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Profile</CardTitle>
                    <CardDescription className="text-gray-400">Your personal information</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 border-2 border-boxinow-primary/30">
                    <AvatarImage src="/avatars/admin.png" />
                    <AvatarFallback className="text-lg bg-boxinow-card text-boxinow-primary">AD</AvatarFallback>
                  </Avatar>
                  <Button variant="outline" className="border-boxinow-card text-gray-300 hover:bg-boxinow-card">Change Photo</Button>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-gray-300">Full Name</Label>
                    <Input id="name" defaultValue="Admin User" className="bg-boxinow-card/50 border-boxinow-card" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-gray-300">Email</Label>
                    <Input id="email" type="email" defaultValue="admin@boxinow.com" className="bg-boxinow-card/50 border-boxinow-card" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-gray-300">Phone</Label>
                    <Input id="phone" defaultValue="+62 812 3456 7890" className="bg-boxinow-card/50 border-boxinow-card" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-gray-300">Role</Label>
                    <Input id="role" defaultValue="Administrator" disabled className="bg-boxinow-card/30 border-boxinow-card text-gray-500" />
                  </div>
                </div>
                <Button className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">Save Changes</Button>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="border-b border-boxinow-card/50 pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-boxinow-warning-dim p-1.5">
                    <Bell className="h-4 w-4 text-boxinow-warning" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Notifications</CardTitle>
                    <CardDescription className="text-gray-400">Configure notification preferences</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {[
                  { label: 'Email notifications', description: 'Receive email for important updates' },
                  { label: 'Push notifications', description: 'Browser push notifications' },
                  { label: 'Temperature alerts', description: 'Get notified on temperature anomalies' },
                  { label: 'Low battery alerts', description: 'Notify when battery is below 20%' },
                  { label: 'Order updates', description: 'Status changes for orders' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-2 border-b border-boxinow-card/30 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-white">{item.label}</p>
                      <p className="text-xs text-gray-400">{item.description}</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="border-b border-boxinow-card/50 pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-boxinow-danger-dim p-1.5">
                    <Shield className="h-4 w-4 text-boxinow-danger" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Security</CardTitle>
                    <CardDescription className="text-gray-400">Account security settings</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password" className="text-gray-300">Current Password</Label>
                  <Input id="current-password" type="password" className="bg-boxinow-card/50 border-boxinow-card" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-gray-300">New Password</Label>
                  <Input id="new-password" type="password" className="bg-boxinow-card/50 border-boxinow-card" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-gray-300">Confirm Password</Label>
                  <Input id="confirm-password" type="password" className="bg-boxinow-card/50 border-boxinow-card" />
                </div>
                <Button className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">Update Password</Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
