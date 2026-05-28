import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { getOrders, updateOrderStatus, type DashboardOrder } from '@/lib/api/orders-dashboard';
import type { OrderStatus } from '@/types/order';
import { createSSE, type SSEClient } from '@/lib/sse';

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

export const orderKeys = {
  list: (branchId: string) => ['orders', branchId] as const,
};

export function useOrders(branchId: string | null) {
  return useQuery({
    queryKey: orderKeys.list(branchId ?? ''),
    queryFn: () => getOrders(branchId!),
    enabled: !!branchId,
    staleTime: 10 * 1000,
    refetchInterval: 30 * 1000, // fallback poll every 30s in case SSE misses something
  });
}

/** SSE subscription — invalidates the orders query on any event from the branch channel */
export function useOrdersSSE(branchId: string | null, branchSlug: string | null) {
  const qc = useQueryClient();
  const esRef = useRef<SSEClient | null>(null);

  useEffect(() => {
    if (!branchSlug || !branchId) return;

    // Fetch-based SSE so the `ngrok-skip-browser-warning` header is sent
    // (native EventSource cannot set headers — see lib/sse.ts).
    const es = createSSE(`${API_URL}/sse/branch/${branchSlug}/orders`);
    esRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event === 'connected') return;
        // Invalidate to refetch fresh list from DB
        qc.invalidateQueries({ queryKey: orderKeys.list(branchId) });
      } catch {
        // ignore
      }
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [branchSlug, branchId, qc]);
}

export function useUpdateOrderStatus(branchId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      updateOrderStatus(branchId, orderId, status),
    onMutate: async ({ orderId, status }) => {
      // Optimistic update
      await qc.cancelQueries({ queryKey: orderKeys.list(branchId) });
      const previous = qc.getQueryData<DashboardOrder[]>(orderKeys.list(branchId));
      qc.setQueryData<DashboardOrder[]>(orderKeys.list(branchId), (old) =>
        old?.map((o) => (o.id === orderId ? { ...o, status } : o)) ?? [],
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(orderKeys.list(branchId), ctx.previous);
      toast.error('Failed to update order status');
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: orderKeys.list(branchId) });
    },
  });
}
