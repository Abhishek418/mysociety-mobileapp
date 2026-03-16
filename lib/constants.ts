export const COLORS = {
    // Primary palette (from design mockups)
    primary: '#0F1B2D',
    primaryDark: '#0A1220',
    primaryLight: '#1A2B45',
    accent: '#2563EB',
    accentLight: '#3B82F6',

    // Status colors
    success: '#10B981',
    successBg: '#D1FAE5',
    successText: '#065F46',
    warning: '#F59E0B',
    warningBg: '#FEF3C7',
    warningText: '#92400E',
    danger: '#EF4444',
    dangerBg: '#FEE2E2',
    dangerText: '#991B1B',
    pending: '#F97316',
    pendingBg: '#FFF7ED',
    pendingText: '#C2410C',

    // Neutrals
    background: '#F5F7FA',
    surface: '#FFFFFF',
    surfaceVariant: '#F0F4F8',
    border: '#E2E8F0',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    textTertiary: '#94A3B8',

    // Tab bar
    tabBar: '#FFFFFF',
    tabActive: '#0F1B2D',
    tabInactive: '#94A3B8',
};

export const EXPENSE_CATEGORIES = [
    { key: 'repairs', label: 'Repairs', color: '#6366F1', icon: 'wrench' },
    { key: 'utilities', label: 'Utilities', color: '#F59E0B', icon: 'flash' },
    { key: 'staff', label: 'Staff', color: '#EF4444', icon: 'people' },
    { key: 'security', label: 'Security', color: '#8B5CF6', icon: 'shield-checkmark' },
    { key: 'cleaning', label: 'Cleaning', color: '#10B981', icon: 'sparkles' },
    { key: 'garden', label: 'Garden', color: '#22C55E', icon: 'leaf' },
    { key: 'elevator', label: 'Elevator', color: '#3B82F6', icon: 'arrow-up' },
    { key: 'other', label: 'Other', color: '#64748B', icon: 'ellipsis-horizontal' },
] as const;

export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]['key'];

export const MAINTENANCE_AMOUNT = 4500; // ₹4,500 default
export const TOTAL_FLATS = 100;
export const SOCIETY_NAME = 'Sunshine City A1';

export const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

export const getCategoryInfo = (key: string) =>
    EXPENSE_CATEGORIES.find((c) => c.key === key) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];

export const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString('en-IN')}`;

export const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
