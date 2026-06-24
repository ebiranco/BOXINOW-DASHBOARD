'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Users, Search, MapPin, Battery, Thermometer, Phone, Mail,
  MoreVertical, Filter, RefreshCw, Truck, Star, Clock, Activity
} from 'lucide-react';

const DRIVERS = [
  { id: 'D-001', name: 'Ali Rezaei', phone: '+98 912 123 4567', email: 'ali@boxinow.ir', box: 'Box Valiasr', status: 'active', rating: 4.8, trips: 342, battery: 92, temp: 4.2, lat: 35.6892, lng: 51.3890, joined: '2024-01-15', lastActive: '2m ago' },
  { id: 'D-002', name: 'Sara Ahmadi', phone: '+98 913 234 5678', email: 'sara@boxinow.ir', box: 'Box Enghelab', status: 'active', rating: 4.9, trips: 521, battery: 78, temp: 3.8, lat: 35.6950, lng: 51.3820, joined: '2023-11-20', lastActive: '5m ago' },
  { id: 'D-003', name: 'Mohammad Hosseini', phone: '+98 912 345 6789', email: 'mohammad@boxinow.ir', box: 'Box Azadi', status: 'active', rating: 4.7, trips: 289, battery: 65, temp: 5.1, lat: 35.6850, lng: 51.3950, joined: '2024-03-10', lastActive: '1m ago' },
  { id: 'D-004', name: 'Fatima Karimi', phone: '+98 913 456 7890', email: 'fatima@boxinow.ir', box: 'Box Tajrish', status: 'busy', rating: 4.6, trips: 198, battery: 88, temp: 2.9, lat: 35.7050, lng: 51.3980, joined: '2024-02-28', lastActive: '10m ago' },
  { id: 'D-005', name: 'Hassan Mohammadi', phone: '+98 912 567 8901', email: 'hassan@boxinow.ir', box: 'Box Vanak', status: 'active', rating: 4.5, trips: 456, battery: 45, temp: 6.3, lat: 35.6980, lng: 51.3750, joined: '2023-09-05', lastActive: '3m ago' },
  { id: 'D-006', name: 'Zahra Sadeghi', phone: '+98 913 678 9012', email: 'zahra@boxinow.ir', box: 'Box Jordan', status: 'offline', rating: 4.8, trips: 312, battery: 71, temp: 4.8, lat: 35.6920, lng: 51.3920, joined: '2024-01-08', lastActive: '5m ago' },
  { id: 'D-007', name: 'Amir Fallahi', phone: '+98 912 789 0123', email: 'amir@boxinow.ir', box: 'Box Elahieh', status: 'active', rating: 4.4, trips: 178, battery: 56, temp: 3.5, lat: 35.6960, lng: 51.3860, joined: '2024-04-12', lastActive: '4m ago' },
  { id: 'D-008', name: 'Maryam Hashemi', phone: '+98 913 890 1234', email: 'maryam@boxinow.ir', box: 'Box Sadeghieh', status: 'active', rating: 4.9, trips: 623, battery: 83, temp: 4.0, lat: 35.6820, lng: 51.3780, joined: '2023-08-18', lastActive: '2m ago' },
  { id: 'D-009', name: 'Hamed Rafiei', phone: '+98 912 901 2345', email: 'hamed@boxinow.ir', box: 'Box Mohseni', status: 'active', rating: 4.3, trips: 145, battery: 39, temp: 5.7, lat: 35.6880, lng: 51.3850, joined: '2024-05-20', lastActive: '1m ago' },
  { id: 'D-010', name: 'Nasrin Ghorbani', phone: '+98 913 012 3456', email: 'nasrin@boxinow.ir', box: 'Box Chamran', status: 'busy', rating: 4.7, trips: 267, battery: 95, temp: 3.2, lat: 35.6940, lng: 51.3900, joined: '2024-02-14', lastActive: '8m ago' },
  { id: 'D-011', name: 'Reza Mohseni', phone: '+98 912 111 2222', email: 'reza@boxinow.ir', box: 'Box Africa', status: 'active', rating: 4.6, trips: 398, battery: 72, temp: 4.5, lat: 35.6910, lng: 51.3870, joined: '2023-12-01', lastActive: '3m ago' },
  { id: 'D-012', name: 'Leila Mohammadi', phone: '+98 913 333 4444', email: 'leila@boxinow.ir', box: 'Box Mirdamad', status: 'active', rating: 4.8, trips: 489, battery: 81, temp: 3.9, lat: 35.6970, lng: 51.3830, joined: '2023-10-15', lastActive: '1m ago' },
];

const stats = [
  { label: 'Total Drivers', value: DRIVERS.length, icon: Users, color: 'text-boxinow-primary' },
  { label: 'Active Now', value: DRIVERS.filter(d => d.status === 'active').length, icon: Truck, color: 'text-boxinow-success' },
  { label: 'Avg Rating', value: (DRIVERS.reduce((a, b) => a + b.rating, 0) / DRIVERS.length).toFixed(1), icon: Star, color: 'text-boxinow-warning' },
  { label: 'Total Trips', value: DRIVERS.reduce((a, b) => a + b.trips, 0).toLocaleString(), icon: Activity, color: 'text-boxinow-secondary' },
];

export default function DriversPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);

  const filteredDrivers = DRIVERS.filter(driver => {
    const matchesSearch = driver.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         driver.box.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || driver.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-boxinow-success/20 text-boxinow-success border-boxinow-success/30';
      case 'busy': return 'bg-boxinow-warning/20 text-boxinow-warning border-boxinow-warning/30';
      case 'offline': return 'bg-boxinow-danger/20 text-boxinow-danger border-boxinow-danger/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-boxinow-bg">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Users className="h-6 w-6 text-boxinow-primary" />
                  <span className="text-gradient">Driver Management</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Manage and monitor your delivery fleet drivers
                </p>
              </div>
              <Button className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.map((stat) => (
                <Card key={stat.label} className="glass-card border-boxinow-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-boxinow-card flex items-center justify-center">
                        <stat.icon className={`h-5 w-5 ${stat.color}`} />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">{stat.label}</p>
                        <p className="text-xl font-bold text-white">{stat.value}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search drivers or boxes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-boxinow-card border-boxinow-card text-white placeholder:text-gray-500"
                />
              </div>
              <div className="flex items-center gap-2">
                {['all', 'active', 'busy', 'offline'].map((status) => (
                  <Button
                    key={status}
                    variant={statusFilter === status ? 'default' : 'outline'}
                    size="sm"
                    className={statusFilter === status 
                      ? 'bg-boxinow-primary text-boxinow-bg' 
                      : 'border-boxinow-card text-gray-400 hover:text-white'}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Driver Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredDrivers.map((driver) => (
                <Card
                  key={driver.id}
                  className={`glass-card cursor-pointer transition-all ${
                    selectedDriver === driver.id
                      ? 'ring-2 ring-boxinow-primary glow-primary'
                      : 'hover:ring-1 hover:ring-boxinow-card'
                  }`}
                  onClick={() => setSelectedDriver(driver.id === selectedDriver ? null : driver.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="h-12 w-12 rounded-full bg-boxinow-card border border-boxinow-card flex items-center justify-center">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                              <circle cx="12" cy="7" r="4"/>
                            </svg>
                          </div>
                          <div
                            className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-boxinow-bg"
                            style={{
                              background: driver.status === 'active' ? '#00FF84' : driver.status === 'busy' ? '#FFB800' : '#FF4D4D',
                            }}
                          />
                        </div>
                        <div>
                          <CardTitle className="text-base text-white">{driver.name}</CardTitle>
                          <p className="text-xs text-gray-400">{driver.id} · {driver.box}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(driver.status)}>
                        {driver.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {/* Rating & Trips */}
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-boxinow-warning fill-boxinow-warning" />
                          <span className="text-white font-medium">{driver.rating}</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-400">
                          <Truck className="h-4 w-4" />
                          <span>{driver.trips} trips</span>
                        </div>
                      </div>

                      {/* Battery & Temp */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                          <Battery className="h-4 w-4 text-gray-400" />
                          <div className="flex-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-400">Battery</span>
                              <span className={`font-medium ${driver.battery > 50 ? 'text-boxinow-success' : driver.battery > 20 ? 'text-boxinow-warning' : 'text-boxinow-danger'}`}>
                                {driver.battery}%
                              </span>
                            </div>
                            <Progress value={driver.battery} className="h-1.5 bg-boxinow-card" />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Thermometer className="h-4 w-4 text-boxinow-primary" />
                          <div>
                            <span className="text-gray-400 text-xs">Temp</span>
                            <p className="text-sm font-medium text-boxinow-primary">{driver.temp}°C</p>
                          </div>
                        </div>
                      </div>

                      {/* Contact (shown when selected) */}
                      {selectedDriver === driver.id && (
                        <div className="pt-3 border-t border-boxinow-card/50 space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Phone className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-300">{driver.phone}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-300">{driver.email}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-300">Joined {driver.joined}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-300">Last active: {driver.lastActive}</span>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" className="flex-1 bg-boxinow-success hover:bg-boxinow-success/80 text-white">
                              <Phone className="mr-2 h-3.5 w-3.5" />
                              Call
                            </Button>
                            <Button size="sm" variant="outline" className="flex-1 border-boxinow-card text-gray-400 hover:text-white">
                              <MapPin className="mr-2 h-3.5 w-3.5" />
                              Track
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
