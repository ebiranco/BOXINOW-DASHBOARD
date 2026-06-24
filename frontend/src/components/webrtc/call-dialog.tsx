'use client';

import React, { useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useWebRTC } from './use-webrtc';
import { CallControls } from './call-controls';

interface CallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  callId: string | null;
  callerName: string;
  callerAvatar?: string;
  receiverName: string;
  receiverAvatar?: string;
  isIncoming?: boolean;
  onAccept?: () => void;
  onReject?: () => void;
}

export function CallDialog({
  open,
  onOpenChange,
  callId,
  callerName,
  callerAvatar,
  receiverName,
  receiverAvatar,
  isIncoming = false,
  onAccept,
  onReject,
}: CallDialogProps) {
  const [callStarted, setCallStarted] = useState(false);
  const { localStream, remoteStream, isMuted, isConnected, startCall, endCall, toggleMute } =
    useWebRTC({
      callId,
      userId: 'current-user',
      onCallEnd: () => onOpenChange(false),
    });

  const handleStartCall = async () => {
    await startCall();
    setCallStarted(true);
  };

  const handleEndCall = () => {
    endCall();
    setCallStarted(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-boxinow-panel border-boxinow-card">
        <DialogHeader>
          <DialogTitle className="text-center text-white">
            {isIncoming ? 'Incoming Call' : 'Voice Call'}
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400">
            {isConnected ? (
              <span className="text-boxinow-success">Connected</span>
            ) : callStarted ? (
              <span className="text-boxinow-warning">Calling...</span>
            ) : (
              'Tap to call'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-4">
          <div className="relative">
            <Avatar className="h-24 w-24 border-2 border-boxinow-primary/30">
              <AvatarImage src={isIncoming ? callerAvatar : receiverAvatar} />
              <AvatarFallback className="text-2xl bg-boxinow-card text-boxinow-primary">
                {(isIncoming ? callerName : receiverName).charAt(0)}
              </AvatarFallback>
            </Avatar>
            {isConnected && (
              <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-boxinow-success border-2 border-boxinow-panel flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-white animate-pulse" />
              </div>
            )}
          </div>

          <div className="text-center">
            <h3 className="text-lg font-semibold text-white">
              {isIncoming ? callerName : receiverName}
            </h3>
            <p className="text-sm text-gray-400">
              {!callStarted && !isIncoming
                ? 'Ready to call'
                : !isConnected
                ? 'Connecting...'
                : 'In call'}
            </p>
          </div>

          {!callStarted && !isIncoming && (
            <Button
              size="lg"
              className="rounded-full h-14 w-14 p-0 bg-boxinow-success hover:bg-boxinow-success/90 text-white shadow-glow-sm hover:shadow-glow-md"
              onClick={handleStartCall}
            >
              <Phone className="h-6 w-6" />
            </Button>
          )}

          {isIncoming && !callStarted && (
            <div className="flex gap-4">
              <Button
                variant="destructive"
                size="lg"
                className="rounded-full h-14 w-14 p-0 bg-boxinow-danger hover:bg-boxinow-danger/90"
                onClick={onReject}
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
              <Button
                size="lg"
                className="rounded-full h-14 w-14 p-0 bg-boxinow-success hover:bg-boxinow-success/90 text-white shadow-glow-sm hover:shadow-glow-md"
                onClick={() => {
                  handleStartCall();
                  onAccept?.();
                }}
              >
                <Phone className="h-6 w-6" />
              </Button>
            </div>
          )}

          {(callStarted || isIncoming) && (
            <CallControls
              isMuted={isMuted}
              isConnected={isConnected}
              onToggleMute={toggleMute}
              onEndCall={handleEndCall}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
