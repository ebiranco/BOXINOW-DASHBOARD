'use client';

import React from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CallControlsProps {
  isMuted: boolean;
  isConnected: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
}

export function CallControls({ isMuted, isConnected, onToggleMute, onEndCall }: CallControlsProps) {
  return (
    <div className="flex items-center gap-4">
      <Button
        variant={isMuted ? 'destructive' : 'secondary'}
        size="icon"
        className={`h-12 w-12 rounded-full ${
          isMuted
            ? 'bg-boxinow-danger/20 text-boxinow-danger hover:bg-boxinow-danger/30'
            : 'bg-boxinow-card text-gray-300 hover:bg-boxinow-card/80'
        }`}
        onClick={onToggleMute}
      >
        {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
      </Button>

      <Button
        variant="destructive"
        size="icon"
        className="h-14 w-14 rounded-full bg-boxinow-danger hover:bg-boxinow-danger/90 text-white shadow-glow-sm hover:shadow-[0_0_15px_rgba(255,77,77,0.4)]"
        onClick={onEndCall}
      >
        <PhoneOff className="h-6 w-6" />
      </Button>

      <Button
        variant="secondary"
        size="icon"
        className="h-12 w-12 rounded-full bg-boxinow-card text-gray-300 hover:bg-boxinow-card/80"
      >
        <Volume2 className="h-5 w-5" />
      </Button>
    </div>
  );
}
