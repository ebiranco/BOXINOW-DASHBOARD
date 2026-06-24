'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Megaphone } from 'lucide-react';

interface AdCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => void;
}

export function AdCreateDialog({ open, onOpenChange, onSubmit }: AdCreateDialogProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    campaign_name: '',
    geofence_lat: '',
    geofence_lng: '',
    geofence_radius: '5000',
    start_date: '',
    end_date: '',
    media_type: 'image' as 'image' | 'video',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      geofence_lat: parseFloat(formData.geofence_lat),
      geofence_lng: parseFloat(formData.geofence_lng),
      geofence_radius: parseInt(formData.geofence_radius),
      status: 'draft',
      impressions: 0,
      clicks: 0,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-boxinow-panel border-boxinow-card">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-boxinow-primary-dim p-1.5">
              <Megaphone className="h-4 w-4 text-boxinow-primary" />
            </div>
            <DialogTitle className="text-white">Create Advertisement</DialogTitle>
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-300">Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="bg-boxinow-card/50 border-boxinow-card"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-gray-300">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              className="bg-boxinow-card/50 border-boxinow-card"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="campaign" className="text-gray-300">Campaign Name</Label>
            <Input
              id="campaign"
              value={formData.campaign_name}
              onChange={(e) => setFormData({ ...formData, campaign_name: e.target.value })}
              required
              className="bg-boxinow-card/50 border-boxinow-card"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="lat" className="text-gray-300">Latitude</Label>
              <Input
                id="lat"
                type="number"
                step="any"
                value={formData.geofence_lat}
                onChange={(e) => setFormData({ ...formData, geofence_lat: e.target.value })}
                required
                className="bg-boxinow-card/50 border-boxinow-card"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lng" className="text-gray-300">Longitude</Label>
              <Input
                id="lng"
                type="number"
                step="any"
                value={formData.geofence_lng}
                onChange={(e) => setFormData({ ...formData, geofence_lng: e.target.value })}
                required
                className="bg-boxinow-card/50 border-boxinow-card"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="radius" className="text-gray-300">Geofence Radius (meters)</Label>
            <Input
              id="radius"
              type="number"
              value={formData.geofence_radius}
              onChange={(e) => setFormData({ ...formData, geofence_radius: e.target.value })}
              required
              className="bg-boxinow-card/50 border-boxinow-card"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-300">Media Type</Label>
            <Select
              value={formData.media_type}
              onValueChange={(v: 'image' | 'video') => setFormData({ ...formData, media_type: v })}
            >
              <SelectTrigger className="bg-boxinow-card/50 border-boxinow-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-boxinow-panel border-boxinow-card">
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="video">Video</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start" className="text-gray-300">Start Date</Label>
              <Input
                id="start"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
                className="bg-boxinow-card/50 border-boxinow-card"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end" className="text-gray-300">End Date</Label>
              <Input
                id="end"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
                className="bg-boxinow-card/50 border-boxinow-card"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="border-boxinow-card text-gray-300 hover:bg-boxinow-card">
              Cancel
            </Button>
            <Button type="submit" className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">
              Create Campaign
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
