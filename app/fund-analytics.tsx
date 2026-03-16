import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    SafeAreaView,
    Dimensions,
    ActivityIndicator,
} from 'react-native';
import { Text, Surface, Appbar, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useFundAnalytics } from '../hooks/useDashboard';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

const { width } = Dimensions.get('window');

export default function FundAnalyticsScreen() {
    const currentYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [yearModalVisible, setYearModalVisible] = useState(false);

    const { data: analytics, isLoading } = useFundAnalytics(selectedYear);

    const years = useMemo(() => {
        const y = [];
        for (let i = currentYear - 3; i <= currentYear + 1; i++) {
            y.push(i);
        }
        return y.reverse();
    }, [currentYear]);

    const chartData = useMemo(() => {
        if (!analytics) {
            return MONTHS.map((_, i) => ({ month: MONTHS[i].substring(0, 3), income: 0, expense: 0 }));
        }
        return analytics.map((d, i) => ({
            month: MONTHS[i].substring(0, 3),
            income: d.income,
            expense: d.expense,
        }));
    }, [analytics]);

    const maxValue = useMemo(() => {
        const max = Math.max(...chartData.map(d => Math.max(d.income, d.expense)));
        return max > 0 ? max * 1.2 : 10000;
    }, [chartData]);

    const totalIncome = useMemo(() => chartData.reduce((a, c) => a + c.income, 0), [chartData]);
    const totalExpense = useMemo(() => chartData.reduce((a, c) => a + c.expense, 0), [chartData]);
    const netBalance = totalIncome - totalExpense;

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Fund Analytics" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Year Selector */}
                <View style={styles.filterContainer}>
                    <Text style={styles.filterLabel}>Select Year</Text>
                    <TouchableOpacity
                        style={styles.dropdownSelector}
                        onPress={() => setYearModalVisible(true)}
                    >
                        <Text style={styles.dropdownText}>{selectedYear}</Text>
                        <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                </View>

                {isLoading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={COLORS.primary} />
                    </View>
                ) : (
                    <>
                        {/* Summary Cards */}
                        <View style={styles.summaryRow}>
                            <Surface style={[styles.summaryCard, { borderLeftColor: '#10B981' }]} elevation={1}>
                                <View style={styles.summaryIconRow}>
                                    <View style={[styles.summaryIcon, { backgroundColor: '#D1FAE5' }]}>
                                        <Ionicons name="arrow-down" size={16} color="#10B981" />
                                    </View>
                                    <Text style={styles.summaryLabel}>Income</Text>
                                </View>
                                <Text style={[styles.summaryValue, { color: '#10B981' }]}>
                                    {formatCurrency(totalIncome)}
                                </Text>
                            </Surface>
                            <Surface style={[styles.summaryCard, { borderLeftColor: '#EF4444' }]} elevation={1}>
                                <View style={styles.summaryIconRow}>
                                    <View style={[styles.summaryIcon, { backgroundColor: '#FEE2E2' }]}>
                                        <Ionicons name="arrow-up" size={16} color="#EF4444" />
                                    </View>
                                    <Text style={styles.summaryLabel}>Expense</Text>
                                </View>
                                <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
                                    {formatCurrency(totalExpense)}
                                </Text>
                            </Surface>
                        </View>

                        {/* Net Balance */}
                        <Surface style={styles.netCard} elevation={1}>
                            <Text style={styles.netLabel}>Net Balance for {selectedYear}</Text>
                            <Text style={[styles.netValue, { color: netBalance >= 0 ? '#10B981' : '#EF4444' }]}>
                                {netBalance >= 0 ? '+' : ''}{formatCurrency(netBalance)}
                            </Text>
                        </Surface>

                        {/* Chart */}
                        <Surface style={styles.chartCard} elevation={1}>
                            <Text style={styles.chartTitle}>Monthly Income vs Expense</Text>
                            <Divider style={{ marginVertical: 12 }} />

                            {/* Legend */}
                            <View style={styles.legend}>
                                <View style={styles.legendItem}>
                                    <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                                    <Text style={styles.legendText}>Income</Text>
                                </View>
                                <View style={styles.legendItem}>
                                    <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                                    <Text style={styles.legendText}>Expense</Text>
                                </View>
                            </View>

                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartScroll}>
                                <View style={styles.chartArea}>
                                    {/* Grid lines */}
                                    <View style={styles.gridLines}>
                                        <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxValue)}</Text></View>
                                        <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxValue * 0.75)}</Text></View>
                                        <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxValue * 0.5)}</Text></View>
                                        <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxValue * 0.25)}</Text></View>
                                        <View style={[styles.gridLine, { borderBottomWidth: 1 }]}><Text style={styles.gridText}>₹0</Text></View>
                                    </View>

                                    {/* Grouped Bars */}
                                    <View style={styles.barsContainer}>
                                        {chartData.map((data, index) => {
                                            const incomeHeight = data.income > 0 ? (data.income / maxValue) * 100 : 0;
                                            const expenseHeight = data.expense > 0 ? (data.expense / maxValue) * 100 : 0;
                                            return (
                                                <View key={index} style={styles.barGroup}>
                                                    <View style={styles.barPair}>
                                                        <View style={styles.barTrack}>
                                                            {data.income > 0 && (
                                                                <View style={[styles.barFill, styles.incomeBar, { height: `${incomeHeight}%` }]} />
                                                            )}
                                                        </View>
                                                        <View style={styles.barTrack}>
                                                            {data.expense > 0 && (
                                                                <View style={[styles.barFill, styles.expenseBar, { height: `${expenseHeight}%` }]} />
                                                            )}
                                                        </View>
                                                    </View>
                                                    <Text style={styles.barLabel}>{data.month}</Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </View>
                            </ScrollView>
                        </Surface>
                    </>
                )}
            </ScrollView>

            {/* Year Selection Modal */}
            <Modal visible={yearModalVisible} transparent animationType="slide">
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setYearModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Select Year</Text>
                        <ScrollView style={styles.modalScroll}>
                            {years.map(y => (
                                <TouchableOpacity
                                    key={y}
                                    style={styles.modalItem}
                                    onPress={() => {
                                        setSelectedYear(y);
                                        setYearModalVisible(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.modalItemText,
                                        y === selectedYear && styles.modalItemTextActive
                                    ]}>
                                        {y}
                                    </Text>
                                    {y === selectedYear && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: COLORS.background },
    appbar: { backgroundColor: COLORS.surface, elevation: 0 },
    appbarTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textPrimary },
    scrollContent: { padding: 16, paddingBottom: 40 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
    filterContainer: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 16, paddingHorizontal: 4,
    },
    filterLabel: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
    dropdownSelector: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
        paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8,
        borderWidth: 1, borderColor: COLORS.border, gap: 8,
    },
    dropdownText: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
    summaryRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    summaryCard: {
        flex: 1, backgroundColor: COLORS.surface, borderRadius: 14, padding: 16,
        borderLeftWidth: 4,
    },
    summaryIconRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    summaryIcon: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    summaryLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
    summaryValue: { fontSize: 20, fontWeight: '800' },
    netCard: {
        backgroundColor: COLORS.surface, borderRadius: 14, padding: 16,
        alignItems: 'center', marginBottom: 16,
    },
    netLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500', marginBottom: 4 },
    netValue: { fontSize: 26, fontWeight: '800' },
    chartCard: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, marginBottom: 16 },
    chartTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
    legend: { flexDirection: 'row', gap: 20, marginBottom: 8 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontSize: 12, color: COLORS.textSecondary },
    chartScroll: { paddingBottom: 10 },
    chartArea: { height: 280, width: Math.max(width - 32, 650), position: 'relative', marginTop: 10 },
    gridLines: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 30,
        justifyContent: 'space-between',
    },
    gridLine: { flex: 1, borderTopWidth: 1, borderColor: '#E2E8F0', justifyContent: 'flex-start' },
    gridText: {
        fontSize: 10, color: COLORS.textSecondary, marginTop: -6,
        backgroundColor: COLORS.surface, alignSelf: 'flex-start', paddingRight: 8,
    },
    barsContainer: {
        flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
        paddingLeft: 50, marginBottom: 30,
    },
    barGroup: { alignItems: 'center', flex: 1, height: '100%', justifyContent: 'flex-end' },
    barPair: { flexDirection: 'row', gap: 3, height: '100%', alignItems: 'flex-end', marginBottom: 8 },
    barTrack: { width: 14, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
    barFill: { width: 14, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
    incomeBar: { backgroundColor: '#10B981' },
    expenseBar: { backgroundColor: '#EF4444' },
    barLabel: { position: 'absolute', bottom: -24, fontSize: 11, color: COLORS.textSecondary },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: {
        backgroundColor: COLORS.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20,
        maxHeight: '50%', padding: 20,
    },
    modalTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textPrimary, marginBottom: 16, textAlign: 'center' },
    modalScroll: { marginBottom: 20 },
    modalItem: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: COLORS.border,
    },
    modalItemText: { fontSize: 16, color: COLORS.textPrimary },
    modalItemTextActive: { color: COLORS.primary, fontWeight: 'bold' },
});
