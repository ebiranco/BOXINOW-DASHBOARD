'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TemperatureChart } from '@/components/charts/temperature-chart';
import { BatteryChart } from '@/components/charts/battery-chart';
import { SpeedChart } from '@/components/charts/speed-chart';
import { OrdersChart } from '@/components/charts/orders-chart';
import { RevenueChart } from '@/components/charts/revenue-chart';
import { Download, Calendar, BarChart3, TrendingUp, Clock, CheckCircle, DollarSign } from 'lucide-react';

export default function AnalyticsPage() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  return (
    <div className="flex h-screen overflow-hidden bg-boxinow-bg">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                  <span className="text-gradient">Analytics Center</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Performance insights and operational intelligence
                </p>
              </div>
              <div className="flex gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-40 bg-boxinow-card/50 border-boxinow-card"
                  />
                  <span className="text-gray-500">to</span>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-40 bg-boxinow-card/50 border-boxinow-card"
                  />
                </div>
                <Button variant="outline" className="border-boxinow-card text-gray-300 hover:bg-boxinow-card">
                  <Download className="mr-2 h-4 w-4" />
                  Export CSV
                </Button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <RevenueChart />
              <OrdersChart />
            </div>

            <Tabs defaultValue="temperature" className="w-full">
              <TabsList className="bg-boxinow-card/50 border border-boxinow-card">
                <TabsTrigger value="temperature" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Temperature</TabsTrigger>
                <TabsTrigger value="battery" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Battery</TabsTrigger>
                <TabsTrigger value="speed" className="data-[state=active]:bg-boxinow-primary data-[state=active]:text-boxinow-bg">Speed</TabsTrigger>
              </TabsList>
              <TabsContent value="temperature">
                <TemperatureChart />
              </TabsContent>
              <TabsContent value="battery">
                <BatteryChart />
              </TabsContent>
              <TabsContent value="speed">
                <SpeedChart />
              </TabsContent>
            </Tabs>

            <div className="grid gap-6 md:grid-cols-3">
              <Card className="glass-card">
                <CardHeader className="border-b border-boxinow-card/50 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
                      <Clock className="h-4 w-4 text-boxinow-primary" />
                    </div>
                    <CardTitle className="text-base font-semibold">Avg Delivery Time</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-3xl font-bold text-white">28 min</div>
                  <p className="text-sm text-gray-400 mt-1">
                    <span className="text-boxinow-success">↓ 12%</span> vs last week
                  </p>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardHeader className="border-b border-boxinow-card/50 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-boxinow-success-dim p-1.5">
                      <CheckCircle className="h-4 w-4 text-boxinow-success" />
                    </div>
                    <CardTitle className="text-base font-semibold">Success Rate</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-3xl font-bold text-white">96.5%</div>
                  <p className="text-sm text-gray-400 mt-1">
                    <span className="text-boxinow-success">↑ 2.1%</span> vs last week
                  </p>
                </CardContent>
              </Card>
              <Card className="glass-card">
                <CardHeader className="border-b border-boxinow-card/50 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-boxinow-secondary-dim p-1.5">
                      <DollarSign className="h-4 w-4 text-boxinow-secondary" />
                    </div>
                    <CardTitle className="text-base font-semibold">Avg Order Value</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-3xl font-bold text-white">Rp 87,500</div>
                  <p className="text-sm text-gray-400 mt-1">
                    <span className="text-boxinow-success">↑ 5.3%</span> vs last week
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
