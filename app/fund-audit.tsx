import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    SafeAreaView,
    ActivityIndicator,
    TouchableOpacity,
    Modal,
    ScrollView,
} from 'react-native';
import { Text, Surface, Appbar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useFundAudit, FundAuditEntry } from '../hooks/useDashboard';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

const TYPE_CONFIG: Record<string, { icon: string; color: string; bg: string; label: string }> = {
    ADDITION: { icon: 'arrow-down-circle', color: '#10B981', bg: '#D1FAE5', label: 'Income' },
    DEDUCTION: { icon: 'arrow-up-circle', color: '#EF4444', bg: '#FEE2E2', label: 'Expense' },
    MANUAL_ADJUSTMENT: { icon: 'create', color: '#3B82F6', bg: '#DBEAFE', label: 'Adjustment' },
};

function formatAuditDate(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatAuditTime(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function AuditItem({ item }: { item: FundAuditEntry }) {
    const config = TYPE_CONFIG[item.type] || TYPE_CONFIG.MANUAL_ADJUSTMENT;
    const isPositive = item.type === 'ADDITION' || (item.type === 'MANUAL_ADJUSTMENT' && item.amount >= 0);

    return (
        <Surface style={styles.auditCard} elevation={1}>
            <View style={[styles.iconContainer, { backgroundColor: config.bg }]}>
                <Ionicons name={config.icon as any} size={22} color={config.color} />
            </View>
            <View style={styles.auditInfo}>
                <View style={styles.auditTopRow}>
                    <Text style={styles.auditDescription} numberOfLines={1}>
                        {item.description || 'No description'}
                    </Text>
                    <View style={[styles.typeBadge, { backgroundColor: config.bg }]}>
                        <Text style={[styles.typeBadgeText, { color: config.color }]}>{config.label}</Text>
                    </View>
                </View>
                <View style={styles.auditBottomRow}>
                    <Text style={styles.auditDate}>
                        {formatAuditDate(item.createdAt)} · {formatAuditTime(item.createdAt)}
                    </Text>
                    <Text style={[styles.auditAmount, { color: isPositive ? '#10B981' : '#EF4444' }]}>
                        {isPositive ? '+' : ''}{formatCurrency(item.amount)}
                    </Text>
                </View>
            </View>
        </Surface>
    );
}

export default function FundAuditScreen() {
    const { data: auditEntries, isLoading } = useFundAudit();

    const currentYear = new Date().getFullYear();
    const currentMonthNum = new Date().getMonth();

    const [selectedYear, setSelectedYear] = useState<number | 'All'>(currentYear);
    const [selectedMonth, setSelectedMonth] = useState<number | 'All'>(currentMonthNum);
    
    const [yearModalVisible, setYearModalVisible] = useState(false);
    const [monthModalVisible, setMonthModalVisible] = useState(false);

    const years = useMemo(() => {
        const y: (number | 'All')[] = ['All'];
        for (let i = currentYear - 3; i <= currentYear + 1; i++) {
            y.push(i);
        }
        return y.reverse();
    }, [currentYear]);

    const monthsData: (number | 'All')[] = ['All', ...Array.from({length: 12}, (_, i) => i)];

    const filteredEntries = useMemo(() => {
        if (!auditEntries) return [];
        return auditEntries.filter(entry => {
            const d = new Date(entry.createdAt);
            const entryYear = d.getFullYear();
            const entryMonth = d.getMonth();
            
            if (selectedYear !== 'All' && entryYear !== selectedYear) return false;
            if (selectedMonth !== 'All' && entryMonth !== selectedMonth) return false;
            
            return true;
        });
    }, [auditEntries, selectedYear, selectedMonth]);

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Fund Audit History" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <View style={styles.filterSection}>
                <TouchableOpacity
                    style={styles.filterButton}
                    onPress={() => setYearModalVisible(true)}
                >
                    <Text style={styles.filterButtonText}>
                        {selectedYear === 'All' ? 'All Years' : selectedYear}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.filterButton}
                    onPress={() => setMonthModalVisible(true)}
                >
                    <Text style={styles.filterButtonText}>
                        {selectedMonth === 'All' ? 'All Months' : MONTHS[selectedMonth as number]}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={COLORS.textSecondary} />
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : filteredEntries.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Ionicons name="document-text-outline" size={48} color={COLORS.textTertiary} />
                    <Text style={styles.emptyText}>No audit entries found</Text>
                    <Text style={styles.emptySubtext}>
                        No fund changes recorded for the selected period.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={filteredEntries}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => <AuditItem item={item} />}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerCount}>
                                {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
                            </Text>
                        </View>
                    }
                />
            )}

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
                                        {y === 'All' ? 'All Years' : y}
                                    </Text>
                                    {y === selectedYear && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Month Selection Modal */}
            <Modal visible={monthModalVisible} transparent animationType="slide">
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setMonthModalVisible(false)}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Select Month</Text>
                        <ScrollView style={styles.modalScroll}>
                            {monthsData.map(m => (
                                <TouchableOpacity
                                    key={m}
                                    style={styles.modalItem}
                                    onPress={() => {
                                        setSelectedMonth(m);
                                        setMonthModalVisible(false);
                                    }}
                                >
                                    <Text style={[
                                        styles.modalItemText,
                                        m === selectedMonth && styles.modalItemTextActive
                                    ]}>
                                        {m === 'All' ? 'All Months' : MONTHS[m as number]}
                                    </Text>
                                    {m === selectedMonth && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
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
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginTop: 16 },
    emptySubtext: { fontSize: 13, color: COLORS.textTertiary, textAlign: 'center', marginTop: 8 },
    listContent: { padding: 16, paddingBottom: 40 },
    headerInfo: { marginBottom: 12 },
    headerCount: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },
    filterSection: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingBottom: 10,
        gap: 12,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    filterButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: COLORS.background,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    filterButtonText: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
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
    auditCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        gap: 12,
    },
    iconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    auditInfo: { flex: 1 },
    auditTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    auditDescription: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, flex: 1, marginRight: 8 },
    typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
    typeBadgeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3 },
    auditBottomRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    auditDate: { fontSize: 12, color: COLORS.textTertiary },
    auditAmount: { fontSize: 15, fontWeight: '700' },
});
