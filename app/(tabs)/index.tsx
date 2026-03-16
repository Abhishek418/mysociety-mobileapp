import React from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Modal,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { Text, Surface } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useSocietyFund, useAdjustFund } from '../../hooks/useDashboard';
import { useMonthlySpending, useExpenses } from '../../hooks/useExpenses';
import { useCurrentMonthMaintenance, useMaintenanceStats, useMyMaintenance } from '../../hooks/useMaintenance';
import { useMyPaymentSubmission, usePendingPayments } from '../../hooks/usePayments';
import { COLORS, SOCIETY_NAME, formatCurrency, formatDate, getCategoryInfo, MONTHS } from '../../lib/constants';

export default function DashboardScreen() {
    const { profile, isAdmin } = useAuth();
    const { data: fund, refetch: refetchFund, isLoading: fundLoading } = useSocietyFund();
    const { data: monthlySpend, refetch: refetchSpend } = useMonthlySpending();
    const { data: myMaintenance, refetch: refetchMaintenance } = useCurrentMonthMaintenance();
    const now = new Date();
    const currentMonth = MONTHS[now.getMonth()];
    const { data: stats, refetch: refetchStats } = useMaintenanceStats(now.getMonth() + 1, now.getFullYear());
    const { data: myAllMaintenance, refetch: refetchAllMaintenance } = useMyMaintenance();

    const myMaintenanceId = myMaintenance?.lineItems?.find(i => i.status === 'pending')?.id 
        || myMaintenance?.lineItems?.[0]?.id;
    const { data: mySubmission, refetch: refetchSubmission } = useMyPaymentSubmission(myMaintenanceId);
    const { data: pending, refetch: refetchPending } = usePendingPayments(isAdmin);
    const { data: expenses, refetch: refetchExpenses } = useExpenses();
    const adjustFund = useAdjustFund();
    const [refreshing, setRefreshing] = React.useState(false);
    const [showFundModal, setShowFundModal] = React.useState(false);
    const [newBalance, setNewBalance] = React.useState('');
    const [remarks, setRemarks] = React.useState('');

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await Promise.allSettled([
                refetchFund(),
                refetchSpend(),
                refetchMaintenance(),
                refetchSubmission(),
                refetchExpenses(),
                refetchPending(),
                refetchStats(),
                refetchAllMaintenance(),
            ]);
        } catch (e) {
            // ignore refresh errors
        } finally {
            setRefreshing(false);
        }
    };

    const recentExpenses = (expenses || []).slice(0, 5);
    
    // Calculate amountDue based on all pending records
    const amountDue = React.useMemo(() => {
        if (!myAllMaintenance) return 0;
        return myAllMaintenance
            .filter(record => record.status === 'pending')
            .reduce((total, record) => {
                const pendingItems = record.lineItems?.filter(item => item.status === 'pending') || [];
                if (pendingItems.length > 0) {
                    return total + pendingItems.reduce((sum, item) => sum + item.amount, 0);
                }
                return total + record.totalAmount;
            }, 0);
    }, [myAllMaintenance]);
    
    // We display the current month's due date, but the badge shows paid only if EVERYTHING is paid.
    // However, if the user has past dues, but current month is paid, the amountDue will still > 0.
    const isFullyPaid = amountDue === 0;
    const dueDate = myMaintenance?.dueDate || 7;

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <View style={styles.societyIcon}>
                        <Ionicons name="business" size={20} color="#FFFFFF" />
                    </View>
                    <View>
                        <Text style={styles.societyName}>{SOCIETY_NAME}</Text>
                        <Text style={styles.unitNumber}>
                            Unit {profile?.flat_number || '---'}
                        </Text>
                    </View>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity style={styles.notifIcon}>
                        <Ionicons name="notifications-outline" size={22} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.avatarSmall} onPress={() => router.push('/profile')}>
                        <Text style={styles.avatarText}>
                            {profile?.full_name?.charAt(0) || 'U'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {/* Fund Balance Card - Admins Only */}
                {isAdmin && (
                    <Surface style={styles.fundCard} elevation={0}>
                        <View style={styles.fundHeader}>
                            <Ionicons name="shield-checkmark" size={16} color="rgba(255,255,255,0.7)" />
                            <Text style={styles.fundLabel}>TOTAL SOCIETY FUND BALANCE</Text>
                        </View>
                        <View style={styles.fundRow}>
                            <Text style={styles.fundAmount}>
                                {fund ? formatCurrency(fund.balance) : '₹---'}
                            </Text>
                            <TouchableOpacity
                                style={styles.editFundBtn}
                                onPress={() => {
                                    setNewBalance(fund ? fund.balance.toString() : '0');
                                    setRemarks('');
                                    setShowFundModal(true);
                                }}
                            >
                                <Ionicons name="pencil" size={16} color="rgba(255,255,255,0.85)" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.fundActions}>
                            <TouchableOpacity style={styles.fundBtn} onPress={() => router.push('/fund-analytics')}>
                                <Text style={styles.fundBtnText}>Analytics</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.fundBtn, styles.fundBtnOutline]} onPress={() => router.push('/fund-audit')}>
                                <Text style={[styles.fundBtnText, styles.fundBtnOutlineText]}>View Audit</Text>
                            </TouchableOpacity>
                        </View>
                    </Surface>
                )}

                {/* Maintenance Due Card */}
                <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/maintenance-due')}>
                    <Surface style={[styles.maintenanceCard, { position: 'relative' }]} elevation={1}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View>
                                <Text style={styles.maintenanceDueLabel}>
                                    Maintenance Due: {dueDate}th {currentMonth} {now.getFullYear()}
                                </Text>
                                <Text style={styles.maintenanceAmount}>
                                    {formatCurrency(amountDue)}
                                </Text>
                            </View>

                            {isFullyPaid ? (
                                <View style={[styles.payBtn, styles.paidBtn]}>
                                    <Text style={[styles.payBtnText, styles.paidBtnText]}>✅ Paid</Text>
                                </View>
                            ) : mySubmission?.status === 'pending' ? (
                                <View style={[styles.monthlyBadge, { backgroundColor: COLORS.warningBg, flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 6 }]}>
                                    <Ionicons name="hourglass-outline" size={10} color={COLORS.warningText} />
                                    <Text style={[styles.monthlyBadgeText, { color: COLORS.warningText, fontSize: 9 }]}>PENDING APPRVL</Text>
                                </View>
                            ) : (
                                <View style={styles.payBtn}>
                                    <Text style={styles.payBtnText}>Pay Now</Text>
                                </View>
                            )}
                        </View>
                    </Surface>
                </TouchableOpacity>

                {/* Rejected notice */}
                {mySubmission?.status === 'rejected' && !isFullyPaid && (
                    <Surface style={[styles.maintenanceCard, { backgroundColor: COLORS.dangerBg, marginTop: 8 }]} elevation={0}>
                        <View style={{ flex: 1 }}>
                            <Text style={[styles.maintenanceDueLabel, { color: COLORS.danger }]}>
                                ⚠️ Payment Rejected
                            </Text>
                            <Text style={[styles.maintenanceAmount, { fontSize: 14, color: COLORS.danger, marginTop: 4 }]}>
                                {mySubmission.rejectionReason || 'Screenshot unclear or amount mismatch. Please resubmit.'}
                            </Text>
                        </View>
                    </Surface>
                )}

                {/* Stats Cards Row */}
                <View style={styles.statsRow}>
                    <TouchableOpacity 
                        style={{ flex: 1 }}
                        activeOpacity={0.7} 
                        onPress={() => router.push('/society-spend-chart')}
                    >
                        <Surface style={[styles.statCard, { width: '100%' }]} elevation={1}>
                            <View style={styles.statHeader}>
                                <Ionicons name="trending-up" size={18} color={COLORS.primary} />
                                <View style={styles.monthlyBadge}>
                                    <Text style={styles.monthlyBadgeText}>MONTHLY</Text>
                                </View>
                            </View>
                            <Text style={styles.statLabel}>Society Spend</Text>
                            <Text style={styles.statValue}>
                                {monthlySpend !== undefined ? formatCurrency(monthlySpend) : '₹---'}
                            </Text>
                            {/* Mini bar chart */}
                            <View style={styles.miniChart}>
                                {[40, 65, 30, 55, 80, 45].map((h, i) => (
                                    <View
                                        key={i}
                                        style={[
                                            styles.chartBar,
                                            {
                                                height: h * 0.3,
                                                backgroundColor: i === 4 ? COLORS.primary : '#E2E8F0',
                                            },
                                        ]}
                                    />
                                ))}
                            </View>
                        </Surface>
                    </TouchableOpacity>

                    <Surface style={styles.statCard} elevation={1}>
                        <View style={styles.statHeader}>
                            {stats?.pendingCount === 0 ? (
                                <>
                                    <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                                    <View style={[styles.monthlyBadge, { backgroundColor: '#D1FAE5' }]}>
                                        <Text style={[styles.monthlyBadgeText, { color: '#065F46' }]}>PAID UP</Text>
                                    </View>
                                </>
                            ) : (
                                <>
                                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                                    <View style={[styles.monthlyBadge, { backgroundColor: '#FEE2E2' }]}>
                                        <Text style={[styles.monthlyBadgeText, { color: '#991B1B' }]}>UNPAID</Text>
                                    </View>
                                </>
                            )}
                        </View>
                        <Text style={styles.statLabel}>Remaining Residents</Text>
                        <Text style={styles.statValue}>
                            {stats !== undefined ? (stats.pendingCount.toString().padStart(2, '0')) : '--'}
                        </Text>
                        <View style={styles.avatarRow}>
                            <Text style={{ fontSize: 11, color: COLORS.textSecondary }}>
                                For {currentMonth} {now.getFullYear()}
                            </Text>
                        </View>
                    </Surface>
                </View>


                {/* Recent Expenses */}
                {recentExpenses.length > 0 && (
                    <>
                        <Text style={styles.sectionTitle}>Recent Expenses</Text>
                        {recentExpenses.map((exp) => {
                            const cat = getCategoryInfo(exp.category);
                            return (
                                <Surface key={exp.id} style={styles.expenseItem} elevation={1}>
                                    <View style={[styles.expenseCatIcon, { backgroundColor: cat.color + '20' }]}>
                                        <Ionicons name={cat.icon as any} size={18} color={cat.color} />
                                    </View>
                                    <View style={styles.expenseInfo}>
                                        <Text style={styles.expenseTitle} numberOfLines={1}>
                                            {exp.title}
                                        </Text>
                                        <Text style={styles.expenseDate}>{formatDate(exp.expenseDate)}</Text>
                                    </View>
                                    <Text style={styles.expenseAmount}>{formatCurrency(exp.amount)}</Text>
                                </Surface>
                            );
                        })}
                    </>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Fund Adjustment Modal */}
            <Modal
                visible={showFundModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowFundModal(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Adjust Fund Balance</Text>
                            <TouchableOpacity onPress={() => setShowFundModal(false)}>
                                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.modalLabel}>Current Balance</Text>
                        <Text style={styles.modalCurrentBalance}>
                            {fund ? formatCurrency(fund.balance) : '₹0'}
                        </Text>

                        <Text style={styles.modalLabel}>New Balance (₹)</Text>
                        <TextInput
                            style={styles.modalInput}
                            value={newBalance}
                            onChangeText={setNewBalance}
                            keyboardType="numeric"
                            placeholder="Enter new balance"
                            placeholderTextColor={COLORS.textTertiary}
                        />

                        <Text style={styles.modalLabel}>Remarks *</Text>
                        <TextInput
                            style={[styles.modalInput, styles.modalTextArea]}
                            value={remarks}
                            onChangeText={setRemarks}
                            placeholder="Reason for adjustment (required)"
                            placeholderTextColor={COLORS.textTertiary}
                            multiline
                            numberOfLines={3}
                            textAlignVertical="top"
                        />

                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.modalCancelBtn}
                                onPress={() => setShowFundModal(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.modalSaveBtn,
                                    (!remarks.trim() || adjustFund.isPending) && styles.modalSaveBtnDisabled,
                                ]}
                                disabled={!remarks.trim() || adjustFund.isPending}
                                onPress={() => {
                                    const parsed = parseFloat(newBalance);
                                    if (isNaN(parsed)) {
                                        Alert.alert('Invalid', 'Please enter a valid number.');
                                        return;
                                    }
                                    adjustFund.mutate(
                                        { newBalance: parsed, remarks: remarks.trim() },
                                        {
                                            onSuccess: () => {
                                                setShowFundModal(false);
                                                Alert.alert('Success', 'Fund balance updated successfully.');
                                            },
                                            onError: (err: any) => {
                                                Alert.alert('Error', err?.message || 'Failed to update fund.');
                                            },
                                        }
                                    );
                                }}
                            >
                                <Text style={styles.modalSaveText}>
                                    {adjustFund.isPending ? 'Saving...' : 'Save'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 56,
        paddingHorizontal: 20,
        paddingBottom: 16,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    societyIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    societyName: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    unitNumber: {
        fontSize: 12,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    notifIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: COLORS.surfaceVariant,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarSmall: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: COLORS.accent,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },
    scroll: {
        flex: 1,
        paddingHorizontal: 16,
    },
    // Fund Card
    fundCard: {
        backgroundColor: COLORS.primary,
        borderRadius: 20,
        padding: 24,
        marginTop: 16,
    },
    fundHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    fundLabel: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '600',
        letterSpacing: 1,
    },
    fundRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20,
    },
    fundAmount: {
        fontSize: 32,
        fontWeight: '800',
        color: '#FFFFFF',
    },
    growthBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(16,185,129,0.2)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    growthText: {
        color: '#10B981',
        fontSize: 12,
        fontWeight: '600',
    },
    fundActions: {
        flexDirection: 'row',
        gap: 12,
    },
    fundBtn: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
    },
    fundBtnText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 14,
    },
    fundBtnOutline: {
        backgroundColor: '#FFFFFF',
    },
    fundBtnOutlineText: {
        color: COLORS.primary,
    },
    editFundBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 'auto',
    },
    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 400,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    modalLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginBottom: 6,
        marginTop: 12,
    },
    modalCurrentBalance: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.primary,
    },
    modalInput: {
        backgroundColor: COLORS.background,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 15,
        color: COLORS.textPrimary,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    modalTextArea: {
        minHeight: 80,
        paddingTop: 12,
    },
    modalActions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 24,
    },
    modalCancelBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: COLORS.background,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    modalCancelText: {
        color: COLORS.textSecondary,
        fontWeight: '600',
        fontSize: 15,
    },
    modalSaveBtn: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: COLORS.primary,
    },
    modalSaveBtnDisabled: {
        opacity: 0.5,
    },
    modalSaveText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 15,
    },
    // Maintenance Due
    maintenanceCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 20,
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    maintenanceDueLabel: {
        fontSize: 13,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    maintenanceAmount: {
        fontSize: 24,
        fontWeight: '800',
        color: COLORS.textPrimary,
        marginTop: 4,
    },
    payBtn: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    payBtnText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },
    paidBtn: {
        backgroundColor: COLORS.successBg,
    },
    paidBtnText: {
        color: COLORS.successText,
    },
    // Stats Row
    statsRow: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 16,
    },
    statCard: {
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
    },
    statHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    monthlyBadge: {
        backgroundColor: '#EEF2FF',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    monthlyBadgeText: {
        fontSize: 9,
        fontWeight: '700',
        color: '#4338CA',
        letterSpacing: 0.5,
    },
    statLabel: {
        fontSize: 13,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    statValue: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.textPrimary,
        marginTop: 2,
    },
    miniChart: {
        flexDirection: 'row',
        gap: 4,
        alignItems: 'flex-end',
        marginTop: 12,
        height: 28,
    },
    chartBar: {
        flex: 1,
        borderRadius: 3,
        minHeight: 6,
    },
    avatarRow: {
        flexDirection: 'row',
        marginTop: 12,
        alignItems: 'center',
    },
    avatarDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginTop: 24,
        marginBottom: 14,
    },
    // Expense Items
    expenseItem: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 12,
    },
    expenseCatIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    expenseInfo: {
        flex: 1,
    },
    expenseTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    expenseDate: {
        fontSize: 12,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    expenseAmount: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    // Admin FAB
    adminActions: {
        position: 'absolute',
        bottom: 24,
        right: 20,
        alignItems: 'flex-end',
        gap: 12,
    },
    configBtn: {
        position: 'absolute',
        bottom: 12,
        right: 12,
        backgroundColor: COLORS.primaryLight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    adminFabSub: {
        backgroundColor: COLORS.primaryLight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 20,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    adminFabTextSmall: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 12,
    },
    adminFab: {
        backgroundColor: COLORS.primary,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 14,
        paddingHorizontal: 22,
        borderRadius: 30,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
    },
    adminFabText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 14,
    },
});
