import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Alert,
    Image,
    RefreshControl,
    Modal,
} from 'react-native';
import { Text, Surface, Button, TextInput } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import {
    usePendingPayments,
    useApprovePayment,
    useRejectPayment,
    PaymentSubmission,
} from '../hooks/usePayments';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

export default function ApprovePaymentsScreen() {
    const { data: pending, refetch, isLoading } = usePendingPayments();
    const approvePayment = useApprovePayment();
    const rejectPayment = useRejectPayment();
    const [refreshing, setRefreshing] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [rejectModalVisible, setRejectModalVisible] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [rejectingId, setRejectingId] = useState<string | null>(null);

    const onRefresh = async () => {
        setRefreshing(true);
        await refetch();
        setRefreshing(false);
    };

    const handleApprove = (submission: PaymentSubmission) => {
        Alert.alert(
            'Approve Payment',
            `Approve payment of ${formatCurrency(submission.amount)} from Flat ${submission.profiles?.flatNumber || '---'}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Approve ✅',
                    onPress: async () => {
                        try {
                            await approvePayment.mutateAsync({
                                submissionId: submission.id,
                                maintenanceId: submission.maintenanceId,
                            });
                            Alert.alert('Success', 'Payment approved and maintenance marked as paid.');
                        } catch (error: any) {
                            Alert.alert('Error', error?.message || 'Failed to approve');
                        }
                    },
                },
            ]
        );
    };

    const handleRejectOpen = (submissionId: string) => {
        setRejectingId(submissionId);
        setRejectReason('');
        setRejectModalVisible(true);
    };

    const handleRejectConfirm = async () => {
        if (!rejectingId) return;
        try {
            await rejectPayment.mutateAsync({
                submissionId: rejectingId,
                reason: rejectReason || undefined,
            });
            setRejectModalVisible(false);
            Alert.alert('Rejected', 'The payment has been rejected. The user can resubmit.');
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to reject');
        }
    };

    const renderItem = ({ item }: { item: PaymentSubmission }) => {
        const monthName = item.maintenance
            ? MONTHS[(item.maintenance.month || 1) - 1]
            : '';
        const yearStr = item.maintenance?.year || '';

        return (
            <Surface style={styles.card} elevation={1}>
                {/* User info header */}
                <View style={styles.cardHeader}>
                    <View style={styles.avatarCircle}>
                        <Text style={styles.avatarLetter}>
                            {item.profiles?.fullName?.charAt(0) || '?'}
                        </Text>
                    </View>
                    <View style={styles.cardInfo}>
                        <Text style={styles.cardName}>
                            {item.profiles?.fullName || 'Unknown'}
                        </Text>
                        <Text style={styles.cardSubtext}>
                            Flat {item.profiles?.flatNumber || '---'} • {monthName} {yearStr}
                        </Text>
                    </View>
                    <Text style={styles.cardAmount}>{formatCurrency(item.amount)}</Text>
                </View>

                {/* Screenshot preview */}
                {item.proofUrl && (
                    <TouchableOpacity
                        onPress={() => setSelectedImage(item.proofUrl)}
                        style={styles.screenshotContainer}
                    >
                        <Image
                            source={{ uri: item.proofUrl }}
                            style={styles.screenshot}
                        />
                        <View style={styles.screenshotOverlay}>
                            <Ionicons name="expand" size={18} color="#FFF" />
                            <Text style={styles.screenshotOverlayText}>View Full</Text>
                        </View>
                    </TouchableOpacity>
                )}

                {/* Submitted time */}
                <Text style={styles.timeAgo}>
                    Submitted: {new Date(item.createdAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                </Text>

                {/* Action buttons */}
                <View style={styles.actions}>
                    <TouchableOpacity
                        style={styles.rejectBtn}
                        onPress={() => handleRejectOpen(item.id)}
                    >
                        <Ionicons name="close-circle" size={18} color={COLORS.danger} />
                        <Text style={styles.rejectBtnText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.approveBtn}
                        onPress={() => handleApprove(item)}
                    >
                        <Ionicons name="checkmark-circle" size={18} color="#FFF" />
                        <Text style={styles.approveBtnText}>Approve</Text>
                    </TouchableOpacity>
                </View>
            </Surface>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Payment Approvals</Text>
                <View style={styles.pendingBadge}>
                    <Text style={styles.pendingBadgeText}>
                        {(pending || []).length} pending
                    </Text>
                </View>
            </View>

            <FlatList
                data={pending || []}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Ionicons name="checkmark-done-circle-outline" size={56} color={COLORS.textTertiary} />
                        <Text style={styles.emptyText}>No pending payments to review</Text>
                        <Text style={styles.emptySubtext}>All caught up! 🎉</Text>
                    </View>
                }
            />

            {/* Image Preview Modal */}
            <Modal visible={!!selectedImage} transparent animationType="fade">
                <TouchableOpacity
                    style={styles.modalOverlay}
                    onPress={() => setSelectedImage(null)}
                    activeOpacity={1}
                >
                    {selectedImage && (
                        <Image source={{ uri: selectedImage }} style={styles.modalImage} />
                    )}
                    <TouchableOpacity
                        style={styles.modalClose}
                        onPress={() => setSelectedImage(null)}
                    >
                        <Ionicons name="close" size={24} color="#FFF" />
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>

            {/* Reject Reason Modal */}
            <Modal visible={rejectModalVisible} transparent animationType="slide">
                <View style={styles.rejectModalOverlay}>
                    <View style={styles.rejectModalContent}>
                        <Text style={styles.rejectModalTitle}>Reject Payment</Text>
                        <Text style={styles.rejectModalSubtitle}>
                            Optionally provide a reason for rejection:
                        </Text>
                        <TextInput
                            value={rejectReason}
                            onChangeText={setRejectReason}
                            mode="outlined"
                            placeholder="e.g., Screenshot is unclear, wrong amount..."
                            multiline
                            numberOfLines={3}
                            style={styles.rejectInput}
                            outlineColor={COLORS.border}
                            activeOutlineColor={COLORS.danger}
                        />
                        <View style={styles.rejectModalActions}>
                            <Button
                                mode="outlined"
                                onPress={() => setRejectModalVisible(false)}
                                style={styles.rejectModalBtn}
                            >
                                Cancel
                            </Button>
                            <Button
                                mode="contained"
                                onPress={handleRejectConfirm}
                                buttonColor={COLORS.danger}
                                style={styles.rejectModalBtn}
                            >
                                Reject
                            </Button>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
        backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border,
    },
    headerTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
    pendingBadge: {
        backgroundColor: COLORS.warningBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
    },
    pendingBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.warningText },
    listContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 100 },
    card: {
        backgroundColor: COLORS.surface, borderRadius: 18, padding: 18, marginBottom: 14,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatarCircle: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center',
    },
    avatarLetter: { color: '#FFF', fontSize: 18, fontWeight: '700' },
    cardInfo: { flex: 1 },
    cardName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
    cardSubtext: { fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
    cardAmount: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
    screenshotContainer: { marginTop: 14, borderRadius: 12, overflow: 'hidden', position: 'relative' },
    screenshot: { width: '100%', height: 160, resizeMode: 'cover' },
    screenshotOverlay: {
        position: 'absolute', bottom: 0, right: 0,
        flexDirection: 'row', alignItems: 'center', gap: 4,
        backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 10, paddingVertical: 6, borderTopLeftRadius: 10,
    },
    screenshotOverlayText: { color: '#FFF', fontSize: 11, fontWeight: '600' },
    timeAgo: { fontSize: 11, color: COLORS.textTertiary, marginTop: 10 },
    actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
    rejectBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 12, borderRadius: 12,
        backgroundColor: COLORS.dangerBg, borderWidth: 1, borderColor: COLORS.danger + '30',
    },
    rejectBtnText: { color: COLORS.danger, fontWeight: '600', fontSize: 14 },
    approveBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, paddingVertical: 12, borderRadius: 12, backgroundColor: COLORS.success,
    },
    approveBtnText: { color: '#FFF', fontWeight: '600', fontSize: 14 },
    empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
    emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary },
    emptySubtext: { fontSize: 14, color: COLORS.textTertiary },
    // Image modal
    modalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.9)',
        justifyContent: 'center', alignItems: 'center',
    },
    modalImage: { width: '90%', height: '70%', resizeMode: 'contain' },
    modalClose: {
        position: 'absolute', top: 56, right: 20,
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center', alignItems: 'center',
    },
    // Reject modal
    rejectModalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    rejectModalContent: {
        backgroundColor: COLORS.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24,
        padding: 24, paddingBottom: 40,
    },
    rejectModalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
    rejectModalSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 8, marginBottom: 16 },
    rejectInput: { backgroundColor: COLORS.surface },
    rejectModalActions: { flexDirection: 'row', gap: 12, marginTop: 20 },
    rejectModalBtn: { flex: 1, borderRadius: 12 },
});
