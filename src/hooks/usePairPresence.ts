"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export type PresenceStatus = "idle" | "reading" | "typing" | "completed";
export type PartnerPresenceStatus = PresenceStatus | "offline";

interface UsePairPresenceOptions {
  pairId: string;
  userId: string;
  partnerId: string | null;
  status: PresenceStatus;
  partnerCompletedToday: boolean;
  onCheckInBroadcast?: () => void;
}

export function usePairPresence({
  pairId,
  userId,
  partnerId,
  status,
  partnerCompletedToday,
  onCheckInBroadcast,
}: UsePairPresenceOptions) {
  const [livePartnerStatus, setLivePartnerStatus] =
    useState<PartnerPresenceStatus>("offline");

  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const latestStatusRef = useRef<PresenceStatus>(status);
  const onBroadcastRef = useRef(onCheckInBroadcast);

  useEffect(() => {
    latestStatusRef.current = status;
    if (subscribedRef.current && channelRef.current) {
      channelRef.current
        .track({
          userId,
          status,
          updatedAt: new Date().toISOString(),
        })
        .catch(() => {});
    }
  }, [status, userId]);

  useEffect(() => {
    onBroadcastRef.current = onCheckInBroadcast;
  }, [onCheckInBroadcast]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();

    const channel = supabase.channel(`presence-pair-${pairId}`, {
      config: { presence: { key: userId } },
    });
    channelRef.current = channel;

    const syncPresence = () => {
      const state = channel.presenceState<{
        userId?: string;
        status?: PresenceStatus;
      }>();

      let nextStatus: PartnerPresenceStatus = "offline";
      for (const [key, presences] of Object.entries(state)) {
        if (key === userId) continue;
        if (partnerId && key !== partnerId) continue;
        const latest = presences[presences.length - 1];
        if (latest?.status) {
          nextStatus = latest.status;
          break;
        }
      }
      setLivePartnerStatus(nextStatus);
    };

    channel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .on("broadcast", { event: "checkin_updated" }, () => {
        onBroadcastRef.current?.();
      })
      .subscribe((subStatus) => {
        if (subStatus === "SUBSCRIBED") {
          subscribedRef.current = true;
          channel
            .track({
              userId,
              status: latestStatusRef.current,
              updatedAt: new Date().toISOString(),
            })
            .catch(() => {});
        }
      });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [pairId, userId, partnerId]);

  const broadcastCheckIn = useCallback(async () => {
    if (!channelRef.current || !subscribedRef.current) return;
    try {
      await channelRef.current.send({
        type: "broadcast",
        event: "checkin_updated",
        payload: { userId },
      });
    } catch {
      // Non-blocking broadcast
    }
  }, [userId]);

  const effectivePartnerStatus: PartnerPresenceStatus = partnerCompletedToday
    ? "completed"
    : livePartnerStatus;

  return {
    partnerStatus: effectivePartnerStatus,
    broadcastCheckIn,
  };
}
