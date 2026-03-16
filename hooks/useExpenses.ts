import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

export interface Expense {
    id: string;
    title: string;
    amount: number;
    category: string;
    description: string | null;
    expenseDate: string;
    receiptUrl: string | null;
    createdBy: string;
    createdAt: string;
}

export function useExpenses() {
    return useQuery({
        queryKey: ['expenses'],
        queryFn: async () => {
            return await apiFetch<Expense[]>('/expenses', { method: 'GET' });
        },
    });
}

export function useMonthlySpending() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    return useQuery({
        queryKey: ['monthlySpending', startOfMonth],
        queryFn: async () => {
            const summary = await apiFetch<{ monthlySpend: number }>('/dashboard/summary', { method: 'GET' });
            return summary.monthlySpend;
        },
    });
}

export function useAddExpense() {
    const qc = useQueryClient();

    return useMutation({
        mutationFn: async (expense: {
            title: string;
            amount: number;
            category: string;
            description?: string;
            expenseDate: string;
            receiptUrl?: string;
            isDistributed?: boolean;
        }) => {
            return await apiFetch<Expense>('/expenses', {
                method: 'POST',
                body: JSON.stringify(expense),
            });
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['expenses'] });
            qc.invalidateQueries({ queryKey: ['monthlySpending'] });
        },
    });
}

export async function uploadReceipt(uri: string, fileName: string): Promise<string | null> {
    try {
        const filePath = `receipts/${Date.now()}_${fileName}`;

        // Use FormData for React Native – fetch(localUri).blob() doesn't work
        // on Android because the whatwg-fetch polyfill can't resolve file:// URIs.
        const formData = new FormData();
        formData.append('', {
            uri,
            name: fileName,
            type: 'image/jpeg',
        } as any);

        const { error } = await supabase.storage
            .from('receipts')
            .upload(filePath, formData, {
                contentType: 'multipart/form-data',
                upsert: false,
            });

        if (error) throw error;

        const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
        return data.publicUrl;
    } catch (error) {
        console.error('Upload error:', error);
        return null;
    }
}
