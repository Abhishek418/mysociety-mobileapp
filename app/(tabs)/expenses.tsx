import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Text, Searchbar, Surface } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useExpenses, Expense } from '../../hooks/useExpenses';
import { COLORS, formatCurrency, formatDate, getCategoryInfo, MONTHS } from '../../lib/constants';

export default function ExpenseLogScreen() {
    const { isAdmin } = useAuth();
    const { data: expenses, refetch, isLoading } = useExpenses();
    const [search, setSearch] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [startDate, setStartDate] = useState<Date | undefined>(undefined);
    const [endDate, setEndDate] = useState<Date | undefined>(undefined);
    const [showPicker, setShowPicker] = useState<'start' | 'end' | null>(null);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const filteredExpenses = useMemo(() => {
        let items = expenses || [];
        
        // Filter by search text
        if (search) {
            const q = search.toLowerCase();
            items = items.filter(
                (e) =>
                    e.title.toLowerCase().includes(q) ||
                    e.category.toLowerCase().includes(q)
            );
        }

        // Filter by date range
        if (startDate || endDate) {
            items = items.filter((e) => {
                const expDate = new Date(e.expenseDate);
                // Zero out time for accurate date comparison
                expDate.setHours(0, 0, 0, 0);
                
                if (startDate && endDate) {
                    const start = new Date(startDate);
                    start.setHours(0, 0, 0, 0);
                    const end = new Date(endDate);
                    end.setHours(23, 59, 59, 999);
                    return expDate >= start && expDate <= end;
                } else if (startDate) {
                    const start = new Date(startDate);
                    start.setHours(0, 0, 0, 0);
                    return expDate >= start;
                } else if (endDate) {
                    const end = new Date(endDate);
                    end.setHours(23, 59, 59, 999);
                    return expDate <= end;
                }
                return true;
            });
        }
        
        return items;
    }, [expenses, search, startDate, endDate]);

    const handleDateChange = (event: any, selectedDate?: Date) => {
        const pickerType = showPicker;
        setShowPicker(Platform.OS === 'ios' ? pickerType : null);
        
        if (selectedDate && pickerType) {
            if (pickerType === 'start') {
                setStartDate(selectedDate);
            } else {
                setEndDate(selectedDate);
            }
        }
    };

    const clearFilters = () => {
        setStartDate(undefined);
        setEndDate(undefined);
    };

    // Group by month
    const grouped = useMemo(() => {
        const groups: { title: string; data: Expense[] }[] = [];
        const map = new Map<string, Expense[]>();

        filteredExpenses.forEach((exp) => {
            const d = new Date(exp.expenseDate);
            const key = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(exp);
        });

        map.forEach((data, title) => groups.push({ title, data }));
        return groups;
    }, [filteredExpenses]);

    const renderExpenseItem = (item: Expense) => {
        const cat = getCategoryInfo(item.category);
        return (
            <Surface key={item.id} style={styles.expenseCard} elevation={1}>
                <View style={styles.expenseRow}>
                    {/* Receipt thumbnail */}
                    <View style={[styles.thumbnail, { backgroundColor: cat.color + '15' }]}>
                        {item.receiptUrl ? (
                            <Ionicons name="image" size={24} color={cat.color} />
                        ) : (
                            <Ionicons name={cat.icon as any} size={24} color={cat.color} />
                        )}
                    </View>

                    <View style={styles.expenseInfo}>
                        <Text style={styles.expenseTitle} numberOfLines={2}>
                            {item.title}
                        </Text>
                        <View style={styles.expenseMeta}>
                            <View style={[styles.categoryBadge, { backgroundColor: cat.color + '20' }]}>
                                <Text style={[styles.categoryText, { color: cat.color }]}>
                                    {cat.label.toUpperCase()}
                                </Text>
                            </View>
                            <Text style={styles.expenseDate}>• {formatDate(item.expenseDate)}</Text>
                        </View>
                    </View>

                    <Text style={styles.expenseAmount}>{formatCurrency(item.amount)}</Text>
                </View>
            </Surface>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Expense Log</Text>
                <View style={styles.headerIcons}>
                    <TouchableOpacity>
                        <Ionicons name="filter" size={20} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity>
                        <Ionicons name="ellipsis-vertical" size={20} color={COLORS.textPrimary} />
                    </TouchableOpacity>
                </View>
            </View>


            {/* Search and Filter */}
            <View style={styles.searchContainer}>
                <Searchbar
                    placeholder="Search invoices, vendors..."
                    value={search}
                    onChangeText={setSearch}
                    style={styles.searchbar}
                    inputStyle={styles.searchInput}
                    iconColor={COLORS.textTertiary}
                    placeholderTextColor={COLORS.textTertiary}
                    elevation={0}
                />
                
                {/* Date Filter Row */}
                <View style={styles.dateFilterRow}>
                    <TouchableOpacity 
                        style={styles.dateButton} 
                        onPress={() => setShowPicker('start')}
                    >
                        <Ionicons name="calendar-outline" size={16} color={COLORS.textTertiary} />
                        <Text style={[styles.dateButtonText, startDate && styles.dateButtonTextActive]}>
                            {startDate ? formatDate(startDate.toISOString()) : 'Start Date'}
                        </Text>
                    </TouchableOpacity>
                    
                    <Text style={styles.dateSeparator}>to</Text>
                    
                    <TouchableOpacity 
                        style={styles.dateButton} 
                        onPress={() => setShowPicker('end')}
                    >
                        <Ionicons name="calendar-outline" size={16} color={COLORS.textTertiary} />
                        <Text style={[styles.dateButtonText, endDate && styles.dateButtonTextActive]}>
                            {endDate ? formatDate(endDate.toISOString()) : 'End Date'}
                        </Text>
                    </TouchableOpacity>

                    {(startDate || endDate) && (
                        <TouchableOpacity style={styles.clearFilterButton} onPress={clearFilters}>
                            <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Date Picker (Hidden normally) */}
                {showPicker && (
                    <DateTimePicker
                        value={(showPicker === 'start' ? startDate : endDate) || new Date()}
                        mode="date"
                        display="default"
                        onChange={handleDateChange}
                        maximumDate={showPicker === 'start' && endDate ? endDate : undefined}
                        minimumDate={showPicker === 'end' && startDate ? startDate : undefined}
                    />
                )}
            </View>

            {/* Expense List */}
            <FlatList
                data={grouped}
                keyExtractor={(item) => item.title}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                renderItem={({ item: group }) => (
                    <View>
                        <Text style={styles.monthHeader}>{group.title.toUpperCase()}</Text>
                        {group.data.map(renderExpenseItem)}
                    </View>
                )}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Ionicons name="receipt-outline" size={48} color={COLORS.textTertiary} />
                        <Text style={styles.emptyText}>No expenses found</Text>
                    </View>
                }
            />

            {/* Admin actions have been moved to the Profile tab */}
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
    searchContainer: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    searchbar: {
        backgroundColor: COLORS.surfaceVariant,
        borderRadius: 12,
        height: 44,
        marginBottom: 12,
    },
    searchInput: {
        fontSize: 14,
        minHeight: 44,
    },
    dateFilterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    dateButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.surfaceVariant,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        gap: 6,
    },
    dateButtonText: {
        fontSize: 13,
        color: COLORS.textTertiary,
        fontWeight: '500',
    },
    dateButtonTextActive: {
        color: COLORS.textPrimary,
        fontWeight: '600',
    },
    dateSeparator: {
        fontSize: 13,
        color: COLORS.textTertiary,
    },
    clearFilterButton: {
        padding: 4,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 100,
    },
    monthHeader: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.textTertiary,
        letterSpacing: 1,
        marginTop: 20,
        marginBottom: 10,
    },
    expenseCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
    },
    expenseRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    thumbnail: {
        width: 56,
        height: 56,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    expenseInfo: {
        flex: 1,
    },
    expenseTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.textPrimary,
        lineHeight: 20,
    },
    expenseMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 6,
    },
    categoryBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    categoryText: {
        fontSize: 9,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    expenseDate: {
        fontSize: 12,
        color: COLORS.textTertiary,
    },
    expenseAmount: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textPrimary,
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
});
