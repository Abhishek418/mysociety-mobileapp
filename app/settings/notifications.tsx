import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { Text, Surface, Switch, Appbar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS } from '../../lib/constants';

export default function NotificationsSettingsScreen() {
    const [pushEnabled, setPushEnabled] = useState(true);
    const [emailEnabled, setEmailEnabled] = useState(false);
    const [maintenanceReminders, setMaintenanceReminders] = useState(true);
    const [expenseAlerts, setExpenseAlerts] = useState(true);

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Notifications" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Surface style={styles.section} elevation={1}>
                    <Text style={styles.sectionTitle}>General Notifications</Text>

                    <View style={styles.settingRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>Push Notifications</Text>
                            <Text style={styles.settingDescription}>Receive alerts directly on your device immediately.</Text>
                        </View>
                        <Switch value={pushEnabled} onValueChange={setPushEnabled} color={COLORS.primary} />
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.settingRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>Email Alerts</Text>
                            <Text style={styles.settingDescription}>Receive weekly summaries and important notices via email.</Text>
                        </View>
                        <Switch value={emailEnabled} onValueChange={setEmailEnabled} color={COLORS.primary} />
                    </View>
                </Surface>

                <Surface style={styles.section} elevation={1}>
                    <Text style={styles.sectionTitle}>App Activity</Text>

                    <View style={styles.settingRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>Maintenance Reminders</Text>
                            <Text style={styles.settingDescription}>Alerts near your due date for monthly society maintenance.</Text>
                        </View>
                        <Switch value={maintenanceReminders} onValueChange={setMaintenanceReminders} color={COLORS.primary} />
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.settingRow}>
                        <View style={styles.settingInfo}>
                            <Text style={styles.settingTitle}>New Expense Alerts</Text>
                            <Text style={styles.settingDescription}>Notify me when new society expenses are recorded.</Text>
                        </View>
                        <Switch value={expenseAlerts} onValueChange={setExpenseAlerts} color={COLORS.primary} />
                    </View>
                </Surface>
            </ScrollView>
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
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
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
    section: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 18,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.primary,
        marginBottom: 16,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    settingInfo: {
        flex: 1,
        marginRight: 16,
    },
    settingTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textPrimary,
        marginBottom: 4,
    },
    settingDescription: {
        fontSize: 13,
        color: COLORS.textSecondary,
        lineHeight: 18,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 12,
    },
});
