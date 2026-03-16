import React, { useMemo } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    SafeAreaView
} from 'react-native';
import { Text, Surface, Appbar, Button } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMyMaintenance } from '../hooks/useMaintenance';
import { useMyPaymentSubmission } from '../hooks/usePayments';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

export default function MaintenanceDueScreen() {
    const { data: myMaintenanceHistory } = useMyMaintenance();

    const pendingRecords = useMemo(() => {
        if (!myMaintenanceHistory) return [];
        return myMaintenanceHistory
            .filter(m => m.status === 'pending')
            .map(m => {
                // Filter out line items that are already paid
                const pendingLineItems = m.lineItems.filter(item => item.status === 'pending');
                // Calculate the true outstanding amount for this month
                const pendingAmount = pendingLineItems.reduce((acc, curr) => acc + curr.amount, 0);
                
                return {
                    ...m,
                    lineItems: pendingLineItems,
                    totalAmount: pendingAmount // Override totalAmount with just the pending sum
                };
            })
            // Filter again in case a record was marked 'pending' but actually has 0 pending line items
            .filter(m => m.lineItems.length > 0);
    }, [myMaintenanceHistory]);

    const totalDue = useMemo(() => {
        return pendingRecords.reduce((acc, curr) => acc + curr.totalAmount, 0);
    }, [pendingRecords]);

    const firstPendingId = pendingRecords.length > 0 ? pendingRecords[0].lineItems[0].id : undefined;
    const { data: mySubmission } = useMyPaymentSubmission(firstPendingId);
    const isPendingApproval = mySubmission?.status === 'pending';

    const handlePayTotal = () => {
        if (pendingRecords.length === 0) return;

        // Comma-separated lists to route params
        const maintenanceIds = pendingRecords.map(r => r.lineItems[0].id).join(',');
        const flatNumber = pendingRecords[0].flatNumber;
        const totalAmountStr = totalDue.toString();

        router.push({
            pathname: '/submit-payment',
            params: {
                maintenanceId: maintenanceIds,
                amount: totalAmountStr,
                isMultiMonth: 'true',
                flatNumber,
            }
        });
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Pending Dues" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Surface style={styles.summaryCard} elevation={1}>
                    <View style={styles.summaryHeader}>
                        <Ionicons name="card" size={24} color={COLORS.primary} />
                        <Text style={styles.summaryLabel}>Total Outstanding Amount</Text>
                    </View>
                    <Text style={styles.summaryValue}>{formatCurrency(totalDue)}</Text>
                    
                    {pendingRecords.length === 0 ? (
                        <View style={styles.successBadge}>
                            <Ionicons name="checkmark-circle" size={16} color="#065F46" />
                            <Text style={styles.successText}>All Clear! No Pending Dues.</Text>
                        </View>
                    ) : (
                        <Text style={styles.summarySubtitle}>
                            Across {pendingRecords.length} pending bill{pendingRecords.length > 1 ? 's' : ''}
                        </Text>
                    )}
                </Surface>

                {pendingRecords.length > 0 && (
                    <View style={styles.listContainer}>
                        <Text style={styles.listTitle}>Breakdown of Dues</Text>
                        
                        {pendingRecords.map((record, index) => {
                            const monthName = MONTHS[record.month - 1];
                            return (
                                <Surface key={index} style={styles.recordItem} elevation={1}>
                                    <View style={styles.recordHeaderRow}>
                                        <View>
                                            <Text style={styles.recordMonth}>{monthName} {record.year}</Text>
                                            <Text style={styles.recordSub}>
                                                Due: {record.dueDate || 7}th {monthName}
                                            </Text>
                                        </View>
                                        <Text style={styles.recordAmount}>
                                            {formatCurrency(record.totalAmount)}
                                        </Text>
                                    </View>
                                    
                                    {/* Breakdown of this month's dues */}
                                    {record.lineItems && record.lineItems.length > 0 && (
                                        <View style={styles.lineItemsContainer}>
                                            {record.lineItems.map((item) => (
                                                <View key={item.id} style={styles.lineItemRow}>
                                                    <Text style={styles.lineItemTitle}>{item.title}</Text>
                                                    <Text style={styles.lineItemAmount}>{formatCurrency(item.amount)}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    )}
                                </Surface>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            {pendingRecords.length > 0 && (
                <View style={styles.bottomBar}>
                    <Button
                        mode="contained"
                        onPress={handlePayTotal}
                        disabled={isPendingApproval}
                        style={[styles.payBtn, isPendingApproval && { backgroundColor: COLORS.warningBg }]}
                        contentStyle={styles.payBtnContent}
                        buttonColor={isPendingApproval ? COLORS.warningBg : COLORS.primary}
                        textColor={isPendingApproval ? COLORS.warningText : '#FFFFFF'}
                        labelStyle={[styles.payBtnLabel, isPendingApproval && { color: COLORS.warningText, fontSize: 13 }]}
                        icon={() => (
                            <Ionicons 
                                name={isPendingApproval ? "hourglass-outline" : "shield-checkmark"} 
                                size={18} 
                                color={isPendingApproval ? COLORS.warningText : '#FFFFFF'} 
                            />
                        )}
                    >
                        {isPendingApproval 
                            ? "Payment Made - Approval Pending" 
                            : `Pay Total (${formatCurrency(totalDue)})`}
                    </Button>
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    appbar: {
        backgroundColor: COLORS.surface,
        elevation: 0,
    },
    appbarTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.textPrimary,
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },
    summaryCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        marginBottom: 24,
    },
    summaryHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 16,
        color: COLORS.textSecondary,
        fontWeight: '600',
    },
    summaryValue: {
        fontSize: 36,
        fontWeight: '900',
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    summarySubtitle: {
        fontSize: 14,
        color: COLORS.textTertiary,
    },
    successBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#D1FAE5',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 6,
        marginTop: 8,
    },
    successText: {
        color: '#065F46',
        fontWeight: 'bold',
        fontSize: 14,
    },
    listContainer: {
        gap: 12,
    },
    listTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    recordItem: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
    },
    recordHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    recordMonth: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    recordSub: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    recordAmount: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.primary,
    },
    lineItemsContainer: {
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        gap: 8,
    },
    lineItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    lineItemTitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        flex: 1,
        paddingRight: 16,
    },
    lineItemAmount: {
        fontSize: 14,
        color: COLORS.textPrimary,
        fontWeight: '600',
    },
    bottomBar: {
        padding: 16,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    payBtn: {
        borderRadius: 14,
    },
    payBtnContent: {
        paddingVertical: 12,
    },
    payBtnLabel: {
        fontSize: 16,
        fontWeight: '700',
    },
});
