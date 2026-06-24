'use client';

import React, { useState } from 'react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { Button } from '@/components/ui/button';
import { AdList } from '@/components/ads/ad-list';
import { AdCreateDialog } from '@/components/ads/ad-create-dialog';
import { Plus, Megaphone } from 'lucide-react';

export default function AdvertisementsPage() {
  const [createOpen, setCreateOpen] = useState(false);

  const handleCreate = (data: any) => {
    console.log('Creating ad:', data);
    setCreateOpen(false);
  };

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
                  <span className="text-gradient">Advertising Engine</span>
                </h1>
                <p className="text-gray-400 text-sm mt-1">
                  Manage ad campaigns and geofenced advertising
                </p>
              </div>
              <Button onClick={() => setCreateOpen(true)} className="bg-boxinow-primary text-boxinow-bg hover:bg-boxinow-primary/90">
                <Plus className="mr-2 h-4 w-4" />
                Create Ad
              </Button>
            </div>

            <AdList />
          </div>
        </main>
      </div>

      <AdCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreate}
      />
    </div>
  );
}
