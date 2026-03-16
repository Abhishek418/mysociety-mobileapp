import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export interface MaintenanceLineItem {
    id: string;
    flatNumber: string;
    residentName: string | null;
    month: number;
    year: number;
    amount: number;
    status: 'pending' | 'paid';
    paidAt: string | null;
    markedBy: string | null;
    createdAt: string;
    expenseId: string | null;
    title: string;
}

export interface MaintenanceRecord {
    flatNumber: string;
    residentName: string | null;
    month: number;
    year: number;
    totalAmount: number;
    status: 'pending' | 'paid';
    paidAt: string | null;
    dueDate: number | null;
    lineItems: MaintenanceLineItem[];
}

export function useMaintenance(month: number, year: number) {
    return useQuery({
        queryKey: ['maintenance', month, year],
        queryFn: async () => {
            return await apiFetch<MaintenanceRecord[]>(`/maintenance?month=${month}&year=${year}`, { method: 'GET' });
        },
    });
}

export function useMyMaintenance() {
    const { profile } = useAuth();

    return useQuery({
        queryKey: ['myMaintenance', profile?.flat_number],
        enabled: !!profile?.flat_number,
        staleTime: 0,
        refetchOnMount: 'always',
        queryFn: async () => {
            return await apiFetch<MaintenanceRecord[]>('/maintenance/my', { method: 'GET' });
        },
    });
}

export function useCurrentMonthMaintenance() {
    const now = new Date();
    const { profile } = useAuth();

    return useQuery({
        queryKey: ['currentMaintenance', profile?.flat_number, now.getMonth() + 1, now.getFullYear()],
        enabled: !!profile?.flat_number,
        staleTime: 0,
        refetchOnMount: 'always',
        queryFn: async () => {
            // we can retrieve it from the `/api/v1/maintenance/current` endpoint defined in plan
            return await apiFetch<MaintenanceRecord>('/maintenance/current', { method: 'GET' });
        },
    });
}

export function useMaintenanceStats(month: number, year: number) {
    return useQuery({
        queryKey: ['maintenanceStats', month, year],
        staleTime: 0,
        refetchOnMount: 'always',
        queryFn: async () => {
            return await apiFetch<{
                total: number;
                collected: number;
                paidCount: number;
                pendingCount: number;
                progress: number;
                recordCount: number;
            }>(`/maintenance/stats?month=${month}&year=${year}`, { method: 'GET' });
        },
    });
}

export function useMarkAsPaid() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async (recordId: string) => {
            await apiFetch(`/maintenance/${recordId}/mark-paid`, { method: 'POST' });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['maintenance'] });
            qc.invalidateQueries({ queryKey: ['maintenanceStats'] });
            qc.invalidateQueries({ queryKey: ['currentMaintenance'] });
            qc.invalidateQueries({ queryKey: ['myMaintenance'] });
        },
    });
}

export function useGenerateMaintenance() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ month, year }: { month: number; year: number }) => {
            await apiFetch('/maintenance/generate', {
                method: 'POST',
                body: JSON.stringify({ month, year }),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['maintenance'] });
            qc.invalidateQueries({ queryKey: ['maintenanceStats'] });
        },
    });
}
