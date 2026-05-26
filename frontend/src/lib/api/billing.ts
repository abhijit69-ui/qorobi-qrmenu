import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { getApiErrorMessage } from '@/lib/api-error';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface BillingState {
  subscription_plan: string | null;
  subscription_status: string;
  billing_cycle: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  last_payment_at: string | null;
  customer_portal_url: string | null;
}

export interface CheckoutResponse {
  transaction_id: string;
}

// ─── API calls ──────────────────────────────────────────────────────────────

async function getBilling(): Promise<BillingState> {
  const res = await api.get<BillingState>('/me/billing');
  return res.data;
}

async function createCheckout(priceId: string): Promise<CheckoutResponse> {
  const res = await api.post<CheckoutResponse>('/me/billing/checkout', {
    price_id: priceId,
  });
  return res.data;
}

async function changePlan(priceId: string): Promise<{ status: string; message: string }> {
  const res = await api.post<{ status: string; message: string }>('/me/billing/change-plan', {
    price_id: priceId,
  });
  return res.data;
}

// ─── Query keys ─────────────────────────────────────────────────────────────

export const billingKeys = {
  state: ['billing'] as const,
};

// ─── Hooks ──────────────────────────────────────────────────────────────────

export function useBilling() {
  return useQuery({
    queryKey: billingKeys.state,
    queryFn: getBilling,
    staleTime: 60 * 1000, // 1 minute
  });
}

export function useCreateCheckout() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: createCheckout,
    onSuccess: () => {
      setTimeout(() => qc.invalidateQueries({ queryKey: billingKeys.state }), 3000);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to start checkout'));
    },
  });
}

export function useChangePlan() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: changePlan,
    onSuccess: (data) => {
      toast.success(data.message);
      // Webhook will update the plan; refetch after a short delay
      setTimeout(() => qc.invalidateQueries({ queryKey: billingKeys.state }), 2000);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to change plan'));
    },
  });
}
