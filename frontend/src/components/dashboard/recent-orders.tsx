'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { formatCurrency, getStatusBadgeColor } from '@/lib/utils';
import { ArrowRight, Clock } from 'lucide-react';

const mockOrders = [
  { id: '1', order_number: 'ORD-001', customer_name: 'Ahmad', status: 'in_transit', total_amount: 85000, created_at: new Date().toISOString() },
  { id: '2', order_number: 'ORD-002', customer_name: 'Siti', status: 'delivered', total_amount: 120000, created_at: new Date().toISOString() },
  { id: '3', order_number: 'ORD-003', customer_name: 'Budi', status: 'pending', total_amount: 65000, created_at: new Date().toISOString() },
  { id: '4', order_number: 'ORD-004', customer_name: 'Rina', status: 'picked_up', total_amount: 95000, created_at: new Date().toISOString() },
  { id: '5', order_number: 'ORD-005', customer_name: 'Dedi', status: 'assigned', total_amount: 75000, created_at: new Date().toISOString() },
];

const statusColors: Record<string, string> = {
  pending: 'bg-boxinow-warning/10 text-boxinow-warning border-boxinow-warning/20',
  assigned: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
  picked_up: 'bg-boxinow-secondary/10 text-boxinow-secondary border-boxinow-secondary/20',
  in_transit: 'bg-boxinow-primary/10 text-boxinow-primary border-boxinow-primary/20',
  delivered: 'bg-boxinow-success/10 text-boxinow-success border-boxinow-success/20',
  cancelled: 'bg-boxinow-danger/10 text-boxinow-danger border-boxinow-danger/20',
};

export function RecentOrders() {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-boxinow-primary" />
          <CardTitle className="text-base font-semibold">Recent Orders</CardTitle>
        </div>
        <Link href="/orders">
          <Button variant="ghost" size="sm" className="text-boxinow-primary hover:bg-boxinow-primary/10">
            View All <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-boxinow-card/50 hover:bg-transparent">
              <TableHead className="text-gray-400 font-medium">Order</TableHead>
              <TableHead className="text-gray-400 font-medium">Customer</TableHead>
              <TableHead className="text-gray-400 font-medium">Status</TableHead>
              <TableHead className="text-gray-400 font-medium text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockOrders.map((order) => (
              <TableRow key={order.id} className="border-boxinow-card/30 hover:bg-boxinow-card/30 transition-colors cursor-pointer">
                <TableCell className="font-medium text-white">{order.order_number}</TableCell>
                <TableCell className="text-gray-300">{order.customer_name}</TableCell>
                <TableCell>
                  <Badge className={`${statusColors[order.status]} border text-[10px] font-medium`}>
                    {order.status.replace('_', ' ')}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-medium text-boxinow-secondary">
                  {formatCurrency(order.total_amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
