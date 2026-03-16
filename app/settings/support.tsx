import React from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Linking } from 'react-native';
import { Text, Surface, Appbar, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS } from '../../lib/constants';

export default function SupportSettingsScreen() {
    const handleEmailSupport = () => {
        Linking.openURL('mailto:support@mysocietyapp.com');
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <Appbar.Header style={styles.appbar}>
                <Appbar.BackAction onPress={() => router.back()} color={COLORS.textPrimary} />
                <Appbar.Content title="Help & Support" titleStyle={styles.appbarTitle} />
            </Appbar.Header>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <Surface style={styles.contactCard} elevation={1}>
                    <View style={styles.iconCircle}>
                        <Ionicons name="chatbubbles" size={32} color={COLORS.primary} />
                    </View>
                    <Text style={styles.contactTitle}>Need Help?</Text>
                    <Text style={styles.contactSubtitle}>
                        Our support team is available 24/7 to assist you with any questions or issues.
                    </Text>
                    
                    <TouchableOpacity style={styles.contactBtn} onPress={handleEmailSupport}>
                        <Ionicons name="mail" size={18} color="#FFFFFF" />
                        <Text style={styles.contactBtnText}>Contact Support</Text>
                    </TouchableOpacity>
                </Surface>

                <Surface style={styles.section} elevation={1}>
                    <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>

                    <View style={styles.faqItem}>
                        <Text style={styles.faqQuestion}>How do I pay my maintenance bill?</Text>
                        <Text style={styles.faqAnswer}>
                            Navigate to the Dashboard and click 'Pay Now' on the Maintenance card. You will be prompted to upload a screenshot of your payment receipt.
                        </Text>
                    </View>

                    <Divider style={styles.divider} />

                    <View style={styles.faqItem}>
                        <Text style={styles.faqQuestion}>Where can I find society expenses?</Text>
                        <Text style={styles.faqAnswer}>
                            All verified society expenses are listed openly under the "Ledger" or "Expenses" tab for complete transparency.
                        </Text>
                    </View>

                    <Divider style={styles.divider} />

                    <View style={styles.faqItem}>
                        <Text style={styles.faqQuestion}>How long does approval take?</Text>
                        <Text style={styles.faqAnswer}>
                            Admins typically review and approve payment receipts within 24-48 hours. Your dashboard will reflect the updated status automatically.
                        </Text>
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
    contactCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 32,
        alignItems: 'center',
        marginBottom: 24,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: COLORS.surfaceVariant,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    contactTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    contactSubtitle: {
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24,
        paddingHorizontal: 16,
    },
    contactBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.primary,
        paddingHorizontal: 24,
        paddingVertical: 14,
        borderRadius: 14,
        gap: 8,
    },
    contactBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
    },
    section: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 20,
    },
    faqItem: {
        paddingVertical: 8,
    },
    faqQuestion: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textPrimary,
        marginBottom: 6,
    },
    faqAnswer: {
        fontSize: 14,
        color: COLORS.textSecondary,
        lineHeight: 20,
    },
    divider: {
        height: 1,
        backgroundColor: COLORS.border,
        marginVertical: 16,
    },
});
