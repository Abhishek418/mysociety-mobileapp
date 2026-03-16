import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { apiFetch } from '../lib/api';

export function useSocietyFund() {
    return useQuery({
        queryKey: ['societyFund'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('society_fund')
                .select('*')
                .limit(1)
                .single();
            if (error) throw error;
            return data as { id: string; balance: number; updated_at: string };
        },
    });
}

export function useAdjustFund() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ newBalance, remarks }: {
            newBalance: number;
            remarks: string;
        }) => {
            await apiFetch('/admin/config/fund', {
                method: 'PUT',
                body: JSON.stringify({ newBalance, remarks }),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['societyFund'] });
        },
    });
}

export interface FundAnalyticsMonth {
    month: number;
    income: number;
    expense: number;
}

export function useFundAnalytics(year: number) {
    return useQuery({
        queryKey: ['fundAnalytics', year],
        queryFn: async () => {
            return await apiFetch<FundAnalyticsMonth[]>(`/dashboard/fund/analytics?year=${year}`, { method: 'GET' });
        },
    });
}

export interface FundAuditEntry {
    id: string;
    amount: number;
    type: 'ADDITION' | 'DEDUCTION' | 'MANUAL_ADJUSTMENT';
    referenceId: string | null;
    description: string;
    createdAt: string;
    createdBy: string;
}

export function useFundAudit() {
    return useQuery({
        queryKey: ['fundAudit'],
        queryFn: async () => {
            return await apiFetch<FundAuditEntry[]>('/dashboard/fund/audit', { method: 'GET' });
        },
    });
}


