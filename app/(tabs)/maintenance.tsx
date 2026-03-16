import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Alert,
    Modal,
    TouchableWithoutFeedback,
} from 'react-native';
import { Text, Searchbar, Surface, Button } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import {
    useMaintenance,
    useMaintenanceStats,
    useMarkAsPaid,
    useGenerateMaintenance,
    MaintenanceRecord,
} from '../../hooks/useMaintenance';
import { COLORS, formatCurrency, MONTHS } from '../../lib/constants';

type FilterTab = 'all' | 'paid' | 'pending' | 'defaulters';

export default function MaintenanceLedgerScreen() {
    const { isAdmin } = useAuth();
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [search, setSearch] = useState('');
    const [activeTab, setActiveTab] = useState<FilterTab>('all');
    const [refreshing, setRefreshing] = useState(false);

    const [monthPickerVisible, setMonthPickerVisible] = useState(false);
    const [yearPickerVisible, setYearPickerVisible] = useState(false);

    const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

    const { data: records, refetch, isLoading } = useMaintenance(month, year);
    const { data: stats, refetch: refetchStats } = useMaintenanceStats(month, year);
    const markAsPaid = useMarkAsPaid();
    const generateMaintenance = useGenerateMaintenance();

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.allSettled([refetch(), refetchStats()]);
        setRefreshing(false);
    };


    const filteredRecords = useMemo(() => {
        let items = records || [];

        // Filter by tab
        if (activeTab === 'paid') items = items.filter((r) => r.status === 'paid');
        else if (activeTab === 'pending') items = items.filter((r) => r.status === 'pending');
        else if (activeTab === 'defaulters') {
            // A "defaulter" is someone overdue for >1 month (simplified: just show pending)
            items = items.filter((r) => r.status === 'pending');
        }

        // Filter by search
        if (search) {
            const q = search.toLowerCase();
            items = items.filter(
                (r) =>
                    r.flatNumber.toLowerCase().includes(q) ||
                    (r.residentName && r.residentName.toLowerCase().includes(q))
            );
        }

        return items;
    }, [records, activeTab, search]);

    const handleMarkPaid = (record: MaintenanceRecord) => {
        Alert.alert(
            'Mark as Paid',
            `Mark flat ${record.flatNumber} (${record.residentName || 'Unknown'}) as paid?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm',
                    onPress: () => markAsPaid.mutate(record.lineItems[0]?.id || ''),
                },
            ]
        );
    };

    const handleGenerate = () => {
        Alert.alert(
            'Generate Records',
            `Generate maintenance records for ${MONTHS[month - 1]} ${year}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Generate',
                    onPress: () => generateMaintenance.mutate({ month, year }),
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: MaintenanceRecord }) => {
        const isPaid = item.status === 'paid';
        return (
            <Surface style={styles.recordCard} elevation={1}>
                <View style={styles.recordRow}>
                    <View style={styles.flatBadge}>
                        <Text style={styles.flatNumber}>{item.flatNumber}</Text>
                    </View>
                    <View style={styles.recordInfo}>
                        <Text style={styles.residentName}>
                            {item.residentName || `Flat ${item.flatNumber}`}
                        </Text>
                        <Text style={styles.recordSubtext}>
                            {isPaid
                                ? `Paid on ${item.paidAt ? new Date(item.paidAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '--'}`
                                : `Due: ${formatCurrency(item.totalAmount)}`}
                        </Text>
                    </View>
                    {isPaid ? (
                        <View style={styles.paidBadge}>
                            <Text style={styles.paidText}>PAID</Text>
                        </View>
                    ) : isAdmin ? (
                        <TouchableOpacity
                            style={styles.pendingBadge}
                            onPress={() => handleMarkPaid(item)}
                        >
                            <Text style={styles.pendingText}>PENDING</Text>
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.pendingBadge}>
                            <Text style={styles.pendingText}>PENDING</Text>
                        </View>
                    )}
                </View>
            </Surface>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Maintenance Ledger</Text>
                <View style={styles.headerIcons}>
                    <TouchableOpacity>
                        <Ionicons name="filter" size={20} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Ionicons name="ellipsis-vertical" size={20} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Month/Year Filter Dropdowns */}
            <View style={styles.monthFilterContainer}>
                {/* Month Dropdown */}
                <TouchableOpacity 
                    style={styles.dropdownButton} 
                    onPress={() => setMonthPickerVisible(true)}
                >
                    <Text style={styles.dropdownText}>{MONTHS[month - 1]}</Text>
                    <Ionicons name="chevron-down" size={16} color={COLORS.textTertiary} />
                </TouchableOpacity>

                {/* Year Dropdown */}
                <TouchableOpacity 
                    style={styles.dropdownButton} 
                    onPress={() => setYearPickerVisible(true)}
                >
                    <Text style={styles.dropdownText}>{year}</Text>
                    <Ionicons name="chevron-down" size={16} color={COLORS.textTertiary} />
                </TouchableOpacity>
            </View>

            {/* Month Picker Modal */}
            <Modal visible={monthPickerVisible} transparent animationType="fade">
                <TouchableWithoutFeedback onPress={() => setMonthPickerVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Select Month</Text>
                            <FlatList
                                data={MONTHS}
                                keyExtractor={(item) => item}
                                renderItem={({ item, index }) => (
                                    <TouchableOpacity
                                        style={[styles.modalOption, month === index + 1 && styles.modalOptionSelected]}
                                        onPress={() => {
                                            setMonth(index + 1);
                                            setMonthPickerVisible(false);
                                        }}
                                    >
                                        <Text style={[styles.modalOptionText, month === index + 1 && styles.modalOptionTextSelected]}>
                                            {item}
                                        </Text>
                                        {month === index + 1 && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                                    </TouchableOpacity>
                                )}
                            />
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            {/* Year Picker Modal */}
            <Modal visible={yearPickerVisible} transparent animationType="fade">
                <TouchableWithoutFeedback onPress={() => setYearPickerVisible(false)}>
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>Select Year</Text>
                            <FlatList
                                data={years}
                                keyExtractor={(item) => item.toString()}
                                renderItem={({ item }) => (
                                    <TouchableOpacity
                                        style={[styles.modalOption, year === item && styles.modalOptionSelected]}
                                        onPress={() => {
                                            setYear(item);
                                            setYearPickerVisible(false);
                                        }}
                                    >
                                        <Text style={[styles.modalOptionText, year === item && styles.modalOptionTextSelected]}>
                                            {item}
                                        </Text>
                                        {year === item && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
                                    </TouchableOpacity>
                                )}
                            />
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            {/* Search */}
            <View style={styles.searchContainer}>
                <Searchbar
                    placeholder="Search Flat Number (e.g. A-101)"
                    value={search}
                    onChangeText={setSearch}
                    style={styles.searchbar}
                    inputStyle={styles.searchInput}
                    iconColor={COLORS.textTertiary}
                    placeholderTextColor={COLORS.textTertiary}
                    elevation={0}
                />
            </View>

            {/* Filter Tabs */}
            <View style={styles.filterRow}>
                {[
                    { key: 'all', label: 'All Flats' },
                    { key: 'paid', label: 'Paid' },
                    { key: 'pending', label: 'Pending' },
                    { key: 'defaulters', label: 'Defaulters' },
                ].map((tab) => (
                    <TouchableOpacity
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key as FilterTab)}
                        style={[styles.filterChip, activeTab === tab.key && styles.filterChipActive]}
                    >
                        <Text
                            style={[
                                styles.filterChipText,
                                activeTab === tab.key && styles.filterChipTextActive,
                            ]}
                        >
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Collection Summary */}
            {stats && stats.recordCount > 0 && (
                <Surface style={styles.summaryCard} elevation={0}>
                    <View style={styles.summaryRow}>
                        <View>
                            <Text style={styles.summaryLabel}>CURRENT MONTH COLLECTION</Text>
                            <Text style={styles.summaryAmount}>{formatCurrency(stats.collected)}</Text>
                        </View>
                        <View style={styles.progressBox}>
                            <Text style={styles.progressLabel}>Progress</Text>
                            <Text style={styles.progressValue}>{stats.progress}%</Text>
                        </View>
                    </View>
                </Surface>
            )}

            {/* Records List */}
            <FlatList
                data={filteredRecords}
                keyExtractor={(item) => item.flatNumber}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListFooterComponent={
                    filteredRecords.length > 0 ? (
                        <View style={styles.footer}>
                            <Text style={styles.footerText}>
                                Showing {filteredRecords.length} of {(records || []).length} flats
                            </Text>
                        </View>
                    ) : null
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Ionicons name="document-outline" size={48} color={COLORS.textTertiary} />
                        <Text style={styles.emptyText}>
                            {isLoading ? 'Loading...' : 'No maintenance records found'}
                        </Text>
                        {isAdmin && !isLoading && (records || []).length === 0 && (
                            <Button
                                mode="contained"
                                onPress={handleGenerate}
                                loading={generateMaintenance.isPending}
                                style={styles.generateBtn}
                                buttonColor={COLORS.primary}
                            >
                                Generate {MONTHS[month - 1]} Records
                            </Button>
                        )}
                    </View>
                }
            />

            {/* Generate FAB for admin */}
            {isAdmin && (records || []).length === 0 && !isLoading && null}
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
        paddingBottom: 12,
        backgroundColor: COLORS.surface,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    headerIcons: {
        flexDirection: 'row',
        gap: 16,
    },
    monthFilterContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingHorizontal: 20,
        paddingVertical: 12,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        gap: 12,
    },
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surfaceVariant,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        gap: 8,
    },
    dropdownText: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        width: '80%',
        maxHeight: '60%',
        padding: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 16,
        textAlign: 'center',
    },
    modalOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    modalOptionSelected: {
        backgroundColor: COLORS.primary + '10',
        borderRadius: 8,
        borderBottomWidth: 0,
    },
    modalOptionText: {
        fontSize: 16,
        color: COLORS.textPrimary,
    },
    modalOptionTextSelected: {
        color: COLORS.primary,
        fontWeight: '700',
    },
    searchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: COLORS.surface,
    },
    searchbar: {
        backgroundColor: COLORS.surfaceVariant,
        borderRadius: 12,
        height: 44,
    },
    searchInput: {
        fontSize: 14,
        minHeight: 44,
    },
    filterRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingBottom: 12,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
        gap: 8,
    },
    filterChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: COLORS.surfaceVariant,
    },
    filterChipActive: {
        backgroundColor: COLORS.primary,
    },
    filterChipText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    filterChipTextActive: {
        color: '#FFFFFF',
    },
    summaryCard: {
        marginHorizontal: 16,
        marginTop: 16,
        backgroundColor: COLORS.surfaceVariant,
        borderRadius: 14,
        padding: 18,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 10,
        fontWeight: '700',
        color: COLORS.textTertiary,
        letterSpacing: 1,
        marginBottom: 4,
    },
    summaryAmount: {
        fontSize: 24,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    progressBox: {
        alignItems: 'flex-end',
    },
    progressLabel: {
        fontSize: 12,
        color: COLORS.textTertiary,
    },
    progressValue: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.success,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 100,
    },
    recordCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
    },
    recordRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    flatBadge: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceVariant,
        justifyContent: 'center',
        alignItems: 'center',
    },
    flatNumber: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    recordInfo: {
        flex: 1,
    },
    residentName: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    recordSubtext: {
        fontSize: 12,
        color: COLORS.textTertiary,
        marginTop: 2,
    },
    paidBadge: {
        backgroundColor: COLORS.successBg,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    paidText: {
        fontSize: 11,
        fontWeight: '700',
        color: COLORS.successText,
    },
    pendingBadge: {
        backgroundColor: COLORS.pendingBg,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 8,
    },
    pendingText: {
        fontSize: 11,
        fontWeight: '700',
        color: COLORS.pendingText,
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    footerText: {
        fontSize: 13,
        color: COLORS.textTertiary,
    },
    empty: {
        alignItems: 'center',
        paddingTop: 60,
        gap: 12,
    },
    emptyText: {
        fontSize: 14,
        color: COLORS.textTertiary,
    },
    generateBtn: {
        marginTop: 12,
        borderRadius: 12,
    },
});
