'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useOrders } from '@/hooks/use-orders';
import { formatCurrency, formatDate, getStatusBadgeColor } from '@/lib/utils';
import { Search, Eye, ShoppingCart } from 'lucide-react';

const mockOrders = [
  { id: '1', order_number: 'ORD-001', customer_name: 'Ahmad Suharto', customer_address: 'Jl. Sudirman No. 123', status: 'in_transit', total_amount: 85000, delivery_fee: 10000, payment_method: 'cash', created_at: '2024-07-15T10:30:00', restaurant_name: 'Warung Padang Sederhana' },
  { id: '2', order_number: 'ORD-002', customer_name: 'Siti Nurhaliza', customer_address: 'Jl. Thamrin No. 456', status: 'delivered', total_amount: 120000, delivery_fee: 15000, payment_method: 'card', created_at: '2024-07-15T11:00:00', restaurant_name: 'Bakso Malang Solo' },
  { id: '3', order_number: 'ORD-003', customer_name: 'Budi Santoso', customer_address: 'Jl. Gatot Subroto No. 789', status: 'pending', total_amount: 65000, delivery_fee: 8000, payment_method: 'online', created_at: '2024-07-15T11:30:00', restaurant_name: 'Mie Ayam Ceker' },
  { id: '4', order_number: 'ORD-004', customer_name: 'Rina Wulandari', customer_address: 'Jl. Diponegoro No. 321', status: 'picked_up', total_amount: 95000, delivery_fee: 12000, payment_method: 'cash', created_at: '2024-07-15T12:00:00', restaurant_name: 'Sate Kambing Mbok Galak' },
  { id: '5', order_number: 'ORD-005', customer_name: 'Dedi Kurniawan', customer_address: 'Jl. Ahmad Yani No. 654', status: 'assigned', total_amount: 75000, delivery_fee: 10000, payment_method: 'online', created_at: '2024-07-15T12:30:00', restaurant_name: 'Nasi Goreng Gila' },
];

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const { orders = mockOrders } = useOrders({ status: statusFilter, search: searchQuery });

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
                  <span className="text-gradient">Order Management</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Track and manage delivery orders in real-time
                </p>
              </div>
            </div>

            <Card className="glass-card overflow-hidden">
              <CardHeader className="border-b border-boxinow-card/50 pb-3">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-boxinow-primary" />
                    <CardTitle className="text-base font-semibold">All Orders</CardTitle>
                  </div>
                  <div className="flex gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                      <Input
                        placeholder="Search orders..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 w-64 bg-boxinow-card/50 border-boxinow-card focus:border-boxinow-primary"
                      />
                    </div>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-40 bg-boxinow-card/50 border-boxinow-card">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent className="bg-boxinow-panel border-boxinow-card">
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="picked_up">Picked Up</SelectItem>
                        <SelectItem value="in_transit">In Transit</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-boxinow-card/50">
                      <TableHead className="text-gray-400">Order #</TableHead>
                      <TableHead className="text-gray-400">Customer</TableHead>
                      <TableHead className="text-gray-400">Restaurant</TableHead>
                      <TableHead className="text-gray-400">Status</TableHead>
                      <TableHead className="text-gray-400">Payment</TableHead>
                      <TableHead className="text-gray-400 text-right">Amount</TableHead>
                      <TableHead className="text-gray-400">Date</TableHead>
                      <TableHead className="text-gray-400 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id} className="border-boxinow-card/30 hover:bg-boxinow-card/30">
                        <TableCell className="font-medium text-white">{order.order_number}</TableCell>
                        <TableCell>
                          <div>
                            <div className="text-gray-200">{order.customer_name}</div>
                            <div className="text-xs text-gray-500">{order.customer_address}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">{order.restaurant_name}</TableCell>
                        <TableCell>
                          <Badge className={`${getStatusBadgeColor(order.status)} border text-[10px] font-medium`}>
                            {order.status.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize text-gray-300">{order.payment_method}</TableCell>
                        <TableCell className="text-right font-medium text-boxinow-secondary">{formatCurrency(order.total_amount)}</TableCell>
                        <TableCell className="text-sm text-gray-400">{formatDate(order.created_at, 'MMM dd, HH:mm')}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedOrder(order)}
                            className="hover:bg-boxinow-card text-gray-400 hover:text-boxinow-primary"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      <Sheet open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <SheetContent className="w-full sm:max-w-lg bg-boxinow-panel border-boxinow-card">
          <SheetHeader>
            <SheetTitle className="text-white">Order Details</SheetTitle>
          </SheetHeader>
          {selectedOrder && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-400">Order Number</p>
                  <p className="font-medium text-white">{selectedOrder.order_number}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Status</p>
                  <Badge className={`${getStatusBadgeColor(selectedOrder.status)} border text-[10px] font-medium`}>
                    {selectedOrder.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-white">Customer</h4>
                <p className="text-sm text-gray-300">{selectedOrder.customer_name}</p>
                <p className="text-sm text-gray-400">{selectedOrder.customer_address}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-white">Restaurant</h4>
                <p className="text-sm text-gray-300">{selectedOrder.restaurant_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-400">Total Amount</p>
                  <p className="font-medium text-boxinow-secondary">{formatCurrency(selectedOrder.total_amount)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Delivery Fee</p>
                  <p className="font-medium text-white">{formatCurrency(selectedOrder.delivery_fee)}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium text-white">Assign Driver</h4>
                <Select>
                  <SelectTrigger className="bg-boxinow-card/50 border-boxinow-card">
                    <SelectValue placeholder="Select driver" />
                  </SelectTrigger>
                  <SelectContent className="bg-boxinow-panel border-boxinow-card">
                    <SelectItem value="driver1">Driver 1 - Andi</SelectItem>
                    <SelectItem value="driver2">Driver 2 - Budi</SelectItem>
                    <SelectItem value="driver3">Driver 3 - Citra</SelectItem>
                  </SelectContent>
                </Select>
                <Button className="w-full mt-2 bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">Assign Driver</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
