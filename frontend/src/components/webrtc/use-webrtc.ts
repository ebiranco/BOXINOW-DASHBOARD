'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface UseWebRTCProps {
  callId: string | null;
  userId: string;
  onCallEnd?: () => void;
}

export function useWebRTC({ callId, userId, onCallEnd }: UseWebRTCProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const peerConnection = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    pc.onicecandidate = (event) => {
      if (event.candidate && channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'ice-candidate',
          payload: { candidate: event.candidate, callId },
        });
      }
    };

    pc.ontrack = (event) => {
      setRemoteStream(event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      setIsConnected(pc.connectionState === 'connected');
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        onCallEnd?.();
      }
    };

    peerConnection.current = pc;
    return pc;
  }, [callId, onCallEnd]);

  const startCall = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setLocalStream(stream);

      const pc = createPeerConnection();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'offer',
          payload: { offer, callId },
        });
      }

      setIsRinging(true);
    } catch (error) {
      console.error('Failed to start call:', error);
    }
  }, [callId, createPeerConnection]);

  const answerCall = useCallback(async (offer: RTCSessionDescriptionInit) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setLocalStream(stream);

      const pc = createPeerConnection();
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'answer',
          payload: { answer, callId },
        });
      }
    } catch (error) {
      console.error('Failed to answer call:', error);
    }
  }, [callId, createPeerConnection]);

  const endCall = useCallback(() => {
    peerConnection.current?.close();
    localStream?.getTracks().forEach((track) => track.stop());
    setLocalStream(null);
    setRemoteStream(null);
    setIsConnected(false);
    setIsRinging(false);

    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'end-call',
        payload: { callId },
      });
    }

    onCallEnd?.();
  }, [callId, localStream, onCallEnd]);

  const toggleMute = useCallback(() => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
    }
  }, [localStream, isMuted]);

  useEffect(() => {
    if (!callId) return;

    const supabase = createClient();
    const channel = supabase.channel(`call-${callId}`);

    channel
      .on('broadcast', { event: 'offer' }, async ({ payload }) => {
        await answerCall(payload.offer);
      })
      .on('broadcast', { event: 'answer' }, async ({ payload }) => {
        if (peerConnection.current) {
          await peerConnection.current.setRemoteDescription(
            new RTCSessionDescription(payload.answer)
          );
        }
      })
      .on('broadcast', { event: 'ice-candidate' }, async ({ payload }) => {
        if (peerConnection.current && payload.candidate) {
          await peerConnection.current.addIceCandidate(
            new RTCIceCandidate(payload.candidate)
          );
        }
      })
      .on('broadcast', { event: 'end-call' }, () => {
        endCall();
      })
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      peerConnection.current?.close();
      localStream?.getTracks().forEach((track) => track.stop());
    };
  }, [callId]);

  return {
    localStream,
    remoteStream,
    isMuted,
    isConnected,
    isRinging,
    startCall,
    answerCall,
    endCall,
    toggleMute,
  };
}
