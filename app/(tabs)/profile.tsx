import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Text, Surface, Switch, Divider } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { COLORS, SOCIETY_NAME } from '../../lib/constants';

export default function ProfileScreen() {
    const { profile, isAdmin, signOut } = useAuth();

    const handleSignOut = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out',
                style: 'destructive',
                onPress: async () => {
                    await signOut();
                    router.replace('/login');
                },
            },
        ]);
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Profile</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* Profile Card */}
                <Surface style={styles.profileCard} elevation={1}>
                    <View style={styles.avatarLarge}>
                        <Text style={styles.avatarLargeText}>
                            {profile?.full_name?.charAt(0) || 'U'}
                        </Text>
                    </View>
                    <Text style={styles.profileName}>{profile?.full_name || 'User'}</Text>
                    <Text style={styles.profileFlat}>Flat {profile?.flat_number || '---'}</Text>
                    <View style={[styles.roleBadge, isAdmin ? styles.adminBadge : styles.memberBadge]}>
                        <Ionicons
                            name={isAdmin ? 'shield-checkmark' : 'person'}
                            size={12}
                            color={isAdmin ? '#4338CA' : COLORS.textSecondary}
                        />
                        <Text
                            style={[
                                styles.roleText,
                                isAdmin ? styles.adminRoleText : styles.memberRoleText,
                            ]}
                        >
                            {isAdmin ? 'Administrator' : 'Member'}
                        </Text>
                    </View>
                </Surface>

                {/* Info Section */}
                <Surface style={styles.section} elevation={1}>
                    <Text style={styles.sectionTitle}>Account Information</Text>
                    <Divider style={styles.divider} />

                    <View style={styles.infoRow}>
                        <Ionicons name="call-outline" size={18} color={COLORS.textTertiary} />
                        <Text style={styles.infoLabel}>Phone</Text>
                        <Text style={styles.infoValue}>{profile?.phone || 'Not set'}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Ionicons name="business-outline" size={18} color={COLORS.textTertiary} />
                        <Text style={styles.infoLabel}>Society</Text>
                        <Text style={styles.infoValue}>{SOCIETY_NAME}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Ionicons name="home-outline" size={18} color={COLORS.textTertiary} />
                        <Text style={styles.infoLabel}>Unit</Text>
                        <Text style={styles.infoValue}>{profile?.flat_number || '---'}</Text>
                    </View>
                </Surface>

                {/* Settings Section */}
                <Surface style={styles.section} elevation={1}>
                    <Text style={styles.sectionTitle}>Settings</Text>
                    <Divider style={styles.divider} />

                    <TouchableOpacity 
                        style={styles.menuItem}
                        onPress={() => router.push('/settings/notifications')}
                    >
                        <Ionicons name="notifications-outline" size={20} color={COLORS.textSecondary} />
                        <Text style={styles.menuLabel}>Notifications</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.menuItem}
                        onPress={() => router.push('/settings/privacy')}
                    >
                        <Ionicons name="lock-closed-outline" size={20} color={COLORS.textSecondary} />
                        <Text style={styles.menuLabel}>Privacy & Security</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={styles.menuItem}
                        onPress={() => router.push('/settings/support')}
                    >
                        <Ionicons name="help-circle-outline" size={20} color={COLORS.textSecondary} />
                        <Text style={styles.menuLabel}>Help & Support</Text>
                        <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                    </TouchableOpacity>
                </Surface>

                {/* Admin Actions Section */}
                {isAdmin && (
                    <Surface style={styles.section} elevation={1}>
                        <Text style={styles.sectionTitle}>Admin Actions</Text>
                        <Divider style={styles.divider} />

                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => router.push('/admin-config')}
                        >
                            <Ionicons name="settings-outline" size={20} color={COLORS.primary} />
                            <Text style={styles.menuLabel}>Maintenance configuration</Text>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => router.push('/approve-payments')}
                        >
                            <Ionicons name="checkmark-done-circle-outline" size={20} color={COLORS.warning} />
                            <Text style={styles.menuLabel}>Pending Approvals</Text>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => router.push('/add-expense')}
                        >
                            <Ionicons name="add-circle-outline" size={20} color={COLORS.success} />
                            <Text style={styles.menuLabel}>Add New Expense</Text>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                        </TouchableOpacity>
                    </Surface>
                )}

                {/* Sign Out */}
                <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
                    <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
                    <Text style={styles.signOutText}>Sign Out</Text>
                </TouchableOpacity>

                <Text style={styles.versionText}>MySociety v1.0.0</Text>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        paddingTop: 56,
        paddingHorizontal: 20,
        paddingBottom: 16,
        backgroundColor: COLORS.surface,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.textPrimary,
    },
    scrollContent: {
        paddingHorizontal: 16,
    },
    profileCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 28,
        alignItems: 'center',
        marginTop: 16,
    },
    avatarLarge: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: COLORS.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 14,
    },
    avatarLargeText: {
        color: '#FFFFFF',
        fontSize: 32,
        fontWeight: '800',
    },
    profileName: {
        fontSize: 22,
        fontWeight: '700',
        color: COLORS.textPrimary,
    },
    profileFlat: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 20,
        marginTop: 12,
    },
    adminBadge: {
        backgroundColor: '#EEF2FF',
    },
    memberBadge: {
        backgroundColor: COLORS.surfaceVariant,
    },
    roleText: {
        fontSize: 12,
        fontWeight: '600',
    },
    adminRoleText: {
        color: '#4338CA',
    },
    memberRoleText: {
        color: COLORS.textSecondary,
    },
    section: {
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 18,
        marginTop: 16,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 8,
    },
    divider: {
        marginBottom: 12,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
    },
    infoLabel: {
        flex: 1,
        fontSize: 14,
        color: COLORS.textSecondary,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    menuLabel: {
        flex: 1,
        fontSize: 15,
        color: COLORS.textPrimary,
    },
    signOutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginTop: 24,
        paddingVertical: 14,
        backgroundColor: COLORS.dangerBg,
        borderRadius: 14,
    },
    signOutText: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.danger,
    },
    versionText: {
        textAlign: 'center',
        fontSize: 12,
        color: COLORS.textTertiary,
        marginTop: 16,
    },
});
