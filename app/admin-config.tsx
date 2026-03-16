import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    Alert,
} from 'react-native';
import { Text, TextInput, Button, Surface } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMaintenanceConfig, useSetMaintenanceConfig } from '../hooks/usePayments';
import { COLORS, MONTHS, formatCurrency } from '../lib/constants';

export default function AdminConfigScreen() {
    const now = new Date();
    const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(now.getFullYear());
    const [amount, setAmount] = useState('');
    const [dueDate, setDueDate] = useState('7');

    const { data: config, isLoading } = useMaintenanceConfig(selectedMonth, selectedYear);
    const setConfig = useSetMaintenanceConfig();

    // Pre-fill when config loads
    React.useEffect(() => {
        if (config) {
            setAmount(config.amount.toString());
            setDueDate(config.dueDate.toString());
        } else {
            setAmount('4500');
            setDueDate('7');
        }
    }, [config]);

    const handleSave = async () => {
        const parsedAmount = parseFloat(amount);
        const parsedDueDate = parseInt(dueDate);

        if (!parsedAmount || parsedAmount <= 0) {
            Alert.alert('Error', 'Please enter a valid maintenance amount.');
            return;
        }
        if (!parsedDueDate || parsedDueDate < 1 || parsedDueDate > 28) {
            Alert.alert('Error', 'Due date must be between 1 and 28.');
            return;
        }

        try {
            await setConfig.mutateAsync({
                month: selectedMonth,
                year: selectedYear,
                amount: parsedAmount,
                dueDate: parsedDueDate,
            });
            Alert.alert(
                'Saved! ✅',
                `Maintenance for ${MONTHS[selectedMonth - 1]} ${selectedYear} set to ${formatCurrency(parsedAmount)}, due on ${parsedDueDate}th.`,
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to save configuration.');
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Info Card */}
                <Surface style={styles.infoCard} elevation={0}>
                    <View style={styles.infoIconCircle}>
                        <Ionicons name="settings" size={24} color={COLORS.accent} />
                    </View>
                    <Text style={styles.infoTitle}>Monthly Maintenance Config</Text>
                    <Text style={styles.infoSubtitle}>
                        Set the maintenance amount and due date for each month.
                        This will be used when generating maintenance records.
                    </Text>
                </Surface>

                {/* Month/Year Selector */}
                <Text style={styles.label}>Select Month</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.monthRow}
                >
                    {MONTHS.map((m, i) => (
                        <Button
                            key={i}
                            mode={selectedMonth === i + 1 ? 'contained' : 'outlined'}
                            onPress={() => setSelectedMonth(i + 1)}
                            compact
                            buttonColor={selectedMonth === i + 1 ? COLORS.primary : undefined}
                            textColor={selectedMonth === i + 1 ? '#FFF' : COLORS.textSecondary}
                            style={styles.monthBtn}
                            labelStyle={styles.monthBtnLabel}
                        >
                            {m.substring(0, 3)}
                        </Button>
                    ))}
                </ScrollView>

                {/* Amount */}
                <Text style={styles.label}>Maintenance Amount</Text>
                <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    mode="outlined"
                    placeholder="4500"
                    keyboardType="decimal-pad"
                    left={<TextInput.Affix text="₹ " />}
                    style={styles.input}
                    outlineColor={COLORS.border}
                    activeOutlineColor={COLORS.primary}
                />

                {/* Due Date */}
                <Text style={styles.label}>Due Date (day of month)</Text>
                <TextInput
                    value={dueDate}
                    onChangeText={setDueDate}
                    mode="outlined"
                    placeholder="7"
                    keyboardType="number-pad"
                    left={<TextInput.Icon icon="calendar" />}
                    style={styles.input}
                    outlineColor={COLORS.border}
                    activeOutlineColor={COLORS.primary}
                />
                <Text style={styles.hint}>
                    Residents will see "Due: {dueDate || '7'}th {MONTHS[selectedMonth - 1]}" on their dashboard.
                </Text>

                {/* Current Config Status */}
                {config && (
                    <Surface style={styles.currentConfig} elevation={0}>
                        <Ionicons name="information-circle" size={18} color={COLORS.accent} />
                        <Text style={styles.currentConfigText}>
                            Currently set: {formatCurrency(config.amount)}, due {config.dueDate}th
                        </Text>
                    </Surface>
                )}
            </ScrollView>

            {/* Save Button */}
            <View style={styles.saveContainer}>
                <Button
                    mode="contained"
                    onPress={handleSave}
                    loading={setConfig.isPending}
                    disabled={setConfig.isPending}
                    style={styles.saveBtn}
                    contentStyle={styles.saveBtnContent}
                    buttonColor={COLORS.primary}
                    labelStyle={styles.saveBtnLabel}
                    icon={({ size, color }) => (
                        <Ionicons name="save" size={20} color={color} />
                    )}
                >
                    Save Configuration
                </Button>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 40 },
    infoCard: {
        backgroundColor: COLORS.surfaceVariant, borderRadius: 18,
        padding: 24, alignItems: 'center', marginBottom: 24,
    },
    infoIconCircle: {
        width: 52, height: 52, borderRadius: 26,
        backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    infoTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
    infoSubtitle: {
        fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, lineHeight: 19,
    },
    label: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 8, marginTop: 20 },
    hint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 6 },
    input: { backgroundColor: COLORS.surface },
    monthRow: { flexDirection: 'row', gap: 6, paddingVertical: 4 },
    monthBtn: { borderRadius: 10 },
    monthBtnLabel: { fontSize: 12 },
    currentConfig: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: '#EEF2FF', borderRadius: 12, padding: 14, marginTop: 20,
    },
    currentConfigText: { fontSize: 13, color: COLORS.accent, fontWeight: '500' },
    saveContainer: {
        padding: 20, paddingBottom: 36,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1, borderTopColor: COLORS.border,
    },
    saveBtn: { borderRadius: 14 },
    saveBtnContent: { paddingVertical: 10 },
    saveBtnLabel: { fontSize: 16, fontWeight: '700' },
});
