'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { formatDate, getStatusBadgeColor } from '@/lib/utils';
import { Megaphone, Eye, Edit, Trash2 } from 'lucide-react';
import type { Advertisement } from '@/types';

const mockAds: Advertisement[] = [
  {
    id: '1',
    title: 'Summer Promo',
    description: '50% off all deliveries',
    media_url: '/ads/summer.jpg',
    media_type: 'image',
    campaign_name: 'Summer 2024',
    geofence_lat: -7.0,
    geofence_lng: 110.4,
    geofence_radius: 5000,
    impressions: 12500,
    clicks: 3400,
    status: 'active',
    start_date: '2024-06-01',
    end_date: '2024-08-31',
    created_at: '2024-06-01',
    updated_at: '2024-06-15',
  },
  {
    id: '2',
    title: 'New Restaurant',
    description: 'Try our new partner restaurant',
    media_url: '/ads/restaurant.jpg',
    media_type: 'image',
    campaign_name: 'Partner Launch',
    geofence_lat: -7.05,
    geofence_lng: 110.45,
    geofence_radius: 3000,
    impressions: 8200,
    clicks: 1800,
    status: 'active',
    start_date: '2024-07-01',
    end_date: '2024-07-31',
    created_at: '2024-07-01',
    updated_at: '2024-07-10',
  },
];

interface AdListProps {
  ads?: Advertisement[];
  onEdit?: (ad: Advertisement) => void;
  onDelete?: (id: string) => void;
}

export function AdList({ ads = mockAds, onEdit, onDelete }: AdListProps) {
  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between border-b border-boxinow-card/50 pb-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
            <Megaphone className="h-4 w-4 text-boxinow-primary" />
          </div>
          <CardTitle className="text-base font-semibold">Advertisements</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-boxinow-card/50">
              <TableHead className="text-gray-400">Title</TableHead>
              <TableHead className="text-gray-400">Campaign</TableHead>
              <TableHead className="text-gray-400">Status</TableHead>
              <TableHead className="text-gray-400">Impressions</TableHead>
              <TableHead className="text-gray-400">Clicks</TableHead>
              <TableHead className="text-gray-400">CTR</TableHead>
              <TableHead className="text-gray-400">Period</TableHead>
              <TableHead className="text-gray-400 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ads.map((ad) => (
              <TableRow key={ad.id} className="border-boxinow-card/30 hover:bg-boxinow-card/30">
                <TableCell>
                  <div>
                    <div className="font-medium text-white">{ad.title}</div>
                    <div className="text-xs text-gray-400">{ad.description}</div>
                  </div>
                </TableCell>
                <TableCell className="text-gray-300">{ad.campaign_name}</TableCell>
                <TableCell>
                  <Badge className={`${getStatusBadgeColor(ad.status)} border text-[10px] font-medium`}>{ad.status}</Badge>
                </TableCell>
                <TableCell className="text-gray-300">{ad.impressions.toLocaleString()}</TableCell>
                <TableCell className="text-gray-300">{ad.clicks.toLocaleString()}</TableCell>
                <TableCell className="text-boxinow-primary font-medium">
                  {((ad.clicks / ad.impressions) * 100).toFixed(1)}%
                </TableCell>
                <TableCell className="text-sm text-gray-400">
                  {formatDate(ad.start_date, 'MMM dd')} - {formatDate(ad.end_date, 'MMM dd')}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="sm" onClick={() => onEdit?.(ad)} className="h-8 w-8 p-0 hover:bg-boxinow-card text-gray-400 hover:text-boxinow-primary">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-boxinow-danger hover:bg-boxinow-danger/10"
                      onClick={() => onDelete?.(ad.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
