import React, { useState, useMemo } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    SafeAreaView,
    Dimensions
} from 'react-native';
import { Text, Surface, Appbar, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useExpenses } from '../hooks/useExpenses';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

const { width } = Dimensions.get('window');

export default function SocietySpendChartScreen() {
    const { data: expenses, isLoading } = useExpenses();
    
    // State for selected year
    const currentYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [yearModalVisible, setYearModalVisible] = useState(false);

    // Calculate dynamic years list (from 2020 to current Year + 1)
    const years = useMemo(() => {
        const y = [];
        for (let i = currentYear - 3; i <= currentYear + 1; i++) {
            y.push(i);
        }
        return y.reverse();
    }, [currentYear]);

    // Aggregate monthly totals for the selected year
    const chartData = useMemo(() => {
        // Initialize 12 months with 0 amount
        const monthlyData = MONTHS.map(month => ({ month: month.substring(0, 3), total: 0 }));
        
        if (!expenses) return monthlyData;

        expenses.forEach(exp => {
            const date = new Date(exp.expenseDate);
            if (date.getFullYear() === selectedYear) {
                const monthIndex = date.getMonth();
                monthlyData[monthIndex].total += exp.amount;
            }
        });

        return monthlyData;
    }, [expenses, selectedYear]);

    // Find max value to calculate percentage heights for the bar chart
    const maxSpend = useMemo(() => {
        const max = Math.max(...chartData.map(d => d.total));
        // Add 20% buffer on top to avoid bars hitting the top
        return max > 0 ? max * 1.2 : 10000; 
    }, [chartData]);
    
    const totalYearSpend = useMemo(() => chartData.reduce((acc, curr) => acc + curr.total, 0), [chartData]);

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Society Spend Analysis" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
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

                <Surface style={styles.chartCard} elevation={1}>
                    <View style={styles.chartSummary}>
                        <Text style={styles.summaryLabel}>Total Spend in {selectedYear}</Text>
                        <Text style={styles.summaryValue}>{formatCurrency(totalYearSpend)}</Text>
                    </View>
                    
                    <Divider style={{ marginVertical: 16 }} />

                    {/* Chart Container */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartScroll}>
                        <View style={styles.chartArea}>
                            {/* Horizontal grid lines */}
                            <View style={styles.gridLines}>
                                <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxSpend)}</Text></View>
                                <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxSpend * 0.75)}</Text></View>
                                <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxSpend * 0.5)}</Text></View>
                                <View style={styles.gridLine}><Text style={styles.gridText}>{formatCurrency(maxSpend * 0.25)}</Text></View>
                                <View style={[styles.gridLine, { borderBottomWidth: 1 }]}><Text style={styles.gridText}>₹0</Text></View>
                            </View>

                            {/* Bars */}
                            <View style={styles.barsContainer}>
                                {chartData.map((data, index) => {
                                    const heightPercent = data.total > 0 ? (data.total / maxSpend) * 100 : 0;
                                    return (
                                        <View key={index} style={styles.barGroup}>
                                            <View style={styles.barTrack}>
                                                {data.total > 0 && (
                                                    <View style={[styles.barFill, { height: `${heightPercent}%` }]} />
                                                )}
                                            </View>
                                            <Text style={styles.barLabel}>{data.month}</Text>
                                        </View>
                                    );
                                })}
                            </View>
                        </View>
                    </ScrollView>
                </Surface>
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
    },
    filterContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingHorizontal: 8,
    },
    filterLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    dropdownSelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
        gap: 8,
    },
    dropdownText: {
        fontSize: 15,
        fontWeight: '500',
        color: COLORS.textPrimary,
    },
    chartCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 16,
    },
    chartSummary: {
        alignItems: 'center',
        marginVertical: 8,
    },
    summaryLabel: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 4,
    },
    summaryValue: {
        fontSize: 28,
        fontWeight: 'bold',
        color: COLORS.primary,
    },
    chartScroll: {
        paddingBottom: 10,
    },
    chartArea: {
        height: 300,
        width: Math.max(width - 32, 600), // Ensure minimum width for scrolling
        position: 'relative',
        marginTop: 10,
    },
    gridLines: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 30, // Leave space for X-axis labels
        justifyContent: 'space-between',
    },
    gridLine: {
        flex: 1,
        borderTopWidth: 1,
        borderColor: '#E2E8F0',
        justifyContent: 'flex-start',
    },
    gridText: {
        fontSize: 10,
        color: COLORS.textSecondary,
        marginTop: -6,
        backgroundColor: COLORS.surface,
        alignSelf: 'flex-start',
        paddingRight: 8,
    },
    barsContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingLeft: 40, // offset for Y axis text
        marginBottom: 30, // matching gridLines bottom
    },
    barGroup: {
        alignItems: 'center',
        flex: 1,
        height: '100%',
        justifyContent: 'flex-end',
    },
    barTrack: {
        width: 24,
        height: '100%',
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginBottom: 8,
    },
    barFill: {
        width: 24,
        backgroundColor: COLORS.primary,
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
    },
    barLabel: {
        position: 'absolute',
        bottom: -24,
        fontSize: 12,
        color: COLORS.textSecondary,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: COLORS.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '50%',
        padding: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.textPrimary,
        marginBottom: 16,
        textAlign: 'center',
    },
    modalScroll: {
        marginBottom: 20,
    },
    modalItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    modalItemText: {
        fontSize: 16,
        color: COLORS.textPrimary,
    },
    modalItemTextActive: {
        color: COLORS.primary,
        fontWeight: 'bold',
    },
});
