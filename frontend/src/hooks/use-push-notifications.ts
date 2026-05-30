'use client';

import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export type PushPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export function usePushNotifications(branchId: string | null) {
  const [permission, setPermission] = useState<PushPermission>('default');
  const [isSubscribing, setIsSubscribing] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    setPermission(Notification.permission as PushPermission);
  }, []);

  const subscribe = useCallback(async () => {
    if (!branchId || !('serviceWorker' in navigator) || !('PushManager' in window)) return;

    setIsSubscribing(true);
    try {
      // 1. Request notification permission
      const perm = await Notification.requestPermission();
      setPermission(perm as PushPermission);
      if (perm !== 'granted') return;

      // 2. Get VAPID public key from backend
      const { data } = await api.get<{ public_key: string }>(`${API_URL}/push/vapid-key`);
      if (!data.public_key) return;

      // 3. Get SW registration
      const registration = await navigator.serviceWorker.ready;

      // 4. Subscribe to push
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.public_key) as BufferSource,
      });

      const { endpoint, keys } = subscription.toJSON() as {
        endpoint: string;
        keys: { p256dh: string; auth: string };
      };

      // 5. Save subscription to backend
      await api.post(`${API_URL}/push/subscribe`, {
        branch_id: branchId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      });
    } catch (err) {
      console.error('Push subscribe failed:', err);
    } finally {
      setIsSubscribing(false);
    }
  }, [branchId]);

  const unsubscribe = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) return;
      await api.delete(`${API_URL}/push/subscribe`, {
        data: { endpoint: subscription.endpoint },
      });
      await subscription.unsubscribe();
      setPermission('default');
    } catch (err) {
      console.error('Push unsubscribe failed:', err);
    }
  }, []);

  return { permission, isSubscribing, subscribe, unsubscribe };
}
