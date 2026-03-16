import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';

// ============================================
// Types
// ============================================
export interface MaintenanceConfig {
    id: string;
    month: number;
    year: number;
    amount: number;
    dueDate: number;
    setBy: string | null;
    createdAt: string;
}

export interface PaymentSubmission {
    id: string;
    maintenanceId: string;
    submittedBy: string;
    amount: number;
    proofUrl: string;
    status: 'pending' | 'approved' | 'rejected';
    reviewedBy: string | null;
    reviewedAt: string | null;
    rejectionReason: string | null;
    createdAt: string;
    // Joined fields
    profiles?: { fullName: string; flatNumber: string };
    maintenance?: { month: number; year: number; flatNumber: string };
}

// ============================================
// Maintenance Config Hooks
// ============================================
export function useMaintenanceConfig(month: number, year: number) {
    return useQuery({
        queryKey: ['maintenanceConfig', month, year],
        queryFn: async () => {
            return await apiFetch<MaintenanceConfig>(`/admin/config/maintenance?month=${month}&year=${year}`, { method: 'GET' });
        },
    });
}

export function useSetMaintenanceConfig() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ month, year, amount, dueDate }: {
            month: number;
            year: number;
            amount: number;
            dueDate?: number;
        }) => {
            await apiFetch('/admin/config/maintenance', {
                method: 'POST',
                body: JSON.stringify({ month, year, amount, dueDate: dueDate || 7 }),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['maintenanceConfig'] });
        },
    });
}

// ============================================
// Payment Submission Hooks
// ============================================
export function useMyPaymentSubmission(maintenanceId: string | undefined) {
    return useQuery({
        queryKey: ['myPaymentSubmission', maintenanceId],
        enabled: !!maintenanceId,
        staleTime: 0,
        refetchOnMount: 'always',
        queryFn: async () => {
            return await apiFetch<PaymentSubmission>(`/payments/my?maintenanceId=${maintenanceId}`, { method: 'GET' });
        },
    });
}

export function usePendingPayments(enabled: boolean = true) {
    return useQuery({
        queryKey: ['pendingPayments'],
        enabled,
        staleTime: 0,
        refetchOnMount: 'always',
        queryFn: async () => {
            return await apiFetch<PaymentSubmission[]>('/admin/payments/pending', { method: 'GET' });
        },
    });
}

export function useAllPayments() {
    return useQuery({
        queryKey: ['allPayments'],
        queryFn: async () => {
            return await apiFetch<PaymentSubmission[]>('/admin/payments', { method: 'GET' });
        },
    });
}

export function useSubmitPayment() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ maintenanceId, amount, screenshotUrl, paymentMode }: {
            maintenanceId: string;
            amount: number;
            screenshotUrl: string | null;
            paymentMode: 'cash' | 'online';
        }) => {
            return await apiFetch<PaymentSubmission>('/payments/submit', {
                method: 'POST',
                body: JSON.stringify({
                    maintenanceId: maintenanceId,
                    amount,
                    proofUrl: screenshotUrl,
                    paymentMode,
                }),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['myPaymentSubmission'] });
            qc.invalidateQueries({ queryKey: ['pendingPayments'] });
            qc.invalidateQueries({ queryKey: ['currentMaintenance'] });
            qc.invalidateQueries({ queryKey: ['myMaintenance'] });
        },
    });
}

export function useApprovePayment() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ submissionId, maintenanceId }: {
            submissionId: string;
            maintenanceId: string;
        }) => {
            await apiFetch(`/admin/payments/${submissionId}/approve`, { method: 'POST' });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['pendingPayments'] });
            qc.invalidateQueries({ queryKey: ['allPayments'] });
            qc.invalidateQueries({ queryKey: ['maintenance'] });
            qc.invalidateQueries({ queryKey: ['maintenanceStats'] });
            qc.invalidateQueries({ queryKey: ['currentMaintenance'] });
            qc.invalidateQueries({ queryKey: ['myPaymentSubmission'] });
            qc.invalidateQueries({ queryKey: ['societyFund'] });
            qc.invalidateQueries({ queryKey: ['fundAnalytics'] });
            qc.invalidateQueries({ queryKey: ['fundAudit'] });
        },
    });
}

export function useRejectPayment() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async ({ submissionId, reason }: {
            submissionId: string;
            reason?: string;
        }) => {
            await apiFetch(`/admin/payments/${submissionId}/reject`, {
                method: 'POST',
                body: JSON.stringify({ reason }),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['pendingPayments'] });
            qc.invalidateQueries({ queryKey: ['allPayments'] });
            qc.invalidateQueries({ queryKey: ['myPaymentSubmission'] });
        },
    });
}
