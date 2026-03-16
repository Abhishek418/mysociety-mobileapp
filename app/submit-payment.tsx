import React, { useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { Text, TextInput, Button, Surface } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSubmitPayment } from '../hooks/usePayments';
import { uploadReceipt } from '../hooks/useExpenses';
import { COLORS, formatCurrency, MONTHS } from '../lib/constants';

export default function SubmitPaymentScreen() {
    const params = useLocalSearchParams<{
        maintenanceId: string;
        amount: string;
        month?: string;
        year?: string;
        flatNumber: string;
        isMultiMonth?: string;
    }>();

    const submitPayment = useSubmitPayment();
    const [amount, setAmount] = useState(params.amount || '4500');
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [paymentMode, setPaymentMode] = useState<'cash' | 'online'>('online');

    const monthName = params.month ? MONTHS[parseInt(params.month) - 1] : '';

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission needed', 'Please grant photo library access.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.7,
        });

        if (!result.canceled && result.assets[0]) {
            setImageUri(result.assets[0].uri);
        }
    };

    const handleSubmit = async () => {
        if (paymentMode === 'online' && !imageUri) {
            Alert.alert('Screenshot Required', 'Please upload a payment screenshot as proof.');
            return;
        }
        if (!params.maintenanceId) {
            Alert.alert('Error', 'No maintenance record found.');
            return;
        }

        setSubmitting(true);
        try {
            let screenshotUrl: string | null = null;
            if (paymentMode === 'online' && imageUri) {
                screenshotUrl = await uploadReceipt(imageUri, `payment_${Date.now()}.jpg`);
                if (!screenshotUrl) {
                    Alert.alert('Error', 'Failed to upload screenshot. Please try again.');
                    setSubmitting(false);
                    return;
                }
            }

            const idList = params.maintenanceId.split(',');
            const splitAmount = parseFloat(amount) / idList.length;

            for (const id of idList) {
                await submitPayment.mutateAsync({
                    maintenanceId: id.trim(),
                    amount: splitAmount,
                    screenshotUrl,
                    paymentMode,
                });
            }

            Alert.alert(
                'Payment Submitted! 🎉',
                paymentMode === 'cash'
                    ? 'Your cash payment has been recorded and submitted for admin approval.'
                    : 'Your payment proof has been submitted for admin approval. You will be notified once it is verified.',
                [{ text: 'OK', onPress: () => router.navigate('/(tabs)') }]
            );
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to submit payment');
        } finally {
            setSubmitting(false);
        }
    };

    const isSubmitDisabled = submitting || (paymentMode === 'online' && !imageUri);

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Payment Summary Card */}
                <Surface style={styles.summaryCard} elevation={1}>
                    <View style={styles.summaryIcon}>
                        <Ionicons name="home" size={24} color={COLORS.primary} />
                    </View>
                    <Text style={styles.summaryTitle}>
                        {params.isMultiMonth === 'true' ? 'Total Arrears Payment' : 'Maintenance Payment'}
                    </Text>
                    <Text style={styles.summarySubtitle}>
                        Flat {params.flatNumber} • {params.isMultiMonth === 'true' ? 'Multiple Pending Months' : `${monthName} ${params.year}`}
                    </Text>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Amount Due</Text>
                        <Text style={styles.summaryAmount}>
                            {formatCurrency(parseFloat(params.amount || '4500'))}
                        </Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Due Date</Text>
                        <Text style={styles.summaryDate}>
                            7th {monthName} {params.year}
                        </Text>
                    </View>
                </Surface>

                {/* Payment Mode Picker */}
                <Text style={styles.label}>Payment Mode</Text>
                <View style={styles.modeRow}>
                    <TouchableOpacity
                        style={[styles.modeOption, paymentMode === 'online' && styles.modeOptionActive]}
                        onPress={() => setPaymentMode('online')}
                    >
                        <Ionicons
                            name="phone-portrait-outline"
                            size={20}
                            color={paymentMode === 'online' ? '#FFFFFF' : COLORS.textSecondary}
                        />
                        <Text style={[styles.modeText, paymentMode === 'online' && styles.modeTextActive]}>
                            Online
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.modeOption, paymentMode === 'cash' && styles.modeOptionActive]}
                        onPress={() => setPaymentMode('cash')}
                    >
                        <Ionicons
                            name="cash-outline"
                            size={20}
                            color={paymentMode === 'cash' ? '#FFFFFF' : COLORS.textSecondary}
                        />
                        <Text style={[styles.modeText, paymentMode === 'cash' && styles.modeTextActive]}>
                            Cash
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Amount Field */}
                <Text style={styles.label}>Payment Amount</Text>
                <TextInput
                    value={amount}
                    onChangeText={setAmount}
                    mode="outlined"
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    left={<TextInput.Affix text="₹ " />}
                    style={styles.input}
                    outlineColor={COLORS.border}
                    activeOutlineColor={COLORS.primary}
                />

                {/* Screenshot Upload – shown only for online payments */}
                {paymentMode === 'online' && (
                    <>
                        <Text style={styles.label}>Payment Screenshot *</Text>
                        <Text style={styles.hint}>
                            Upload a screenshot of your UPI/bank payment as proof
                        </Text>
                        <TouchableOpacity style={styles.uploadArea} onPress={pickImage}>
                            {imageUri ? (
                                <Image source={{ uri: imageUri }} style={styles.previewImage} />
                            ) : (
                                <>
                                    <View style={styles.uploadIconCircle}>
                                        <Ionicons name="camera" size={28} color={COLORS.accent} />
                                    </View>
                                    <Text style={styles.uploadText}>Tap to Upload Screenshot</Text>
                                    <Text style={styles.uploadHint}>PNG, JPG up to 10MB</Text>
                                </>
                            )}
                        </TouchableOpacity>
                        {imageUri && (
                            <TouchableOpacity onPress={pickImage} style={styles.changeBtn}>
                                <Text style={styles.changeBtnText}>Change Screenshot</Text>
                            </TouchableOpacity>
                        )}
                    </>
                )}

                {paymentMode === 'cash' && (
                    <Surface style={styles.cashNote} elevation={0}>
                        <Ionicons name="information-circle-outline" size={18} color={COLORS.accent} />
                        <Text style={styles.cashNoteText}>
                            Cash payment does not require a screenshot. The admin will verify and approve your payment manually.
                        </Text>
                    </Surface>
                )}
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.submitContainer}>
                <Button
                    mode="contained"
                    onPress={handleSubmit}
                    loading={submitting}
                    disabled={isSubmitDisabled}
                    style={styles.submitBtn}
                    contentStyle={styles.submitBtnContent}
                    buttonColor={COLORS.primary}
                    labelStyle={styles.submitBtnLabel}
                    icon={({ size, color }) => (
                        <Ionicons name="checkmark-circle" size={20} color={color} />
                    )}
                >
                    Submit for Approval
                </Button>
                <Text style={styles.submitNote}>
                    Your payment will be verified by the society admin within 24 hours.
                </Text>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    scroll: { flex: 1 },
    scrollContent: { padding: 20, paddingBottom: 40 },
    summaryCard: {
        backgroundColor: COLORS.surface,
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        marginBottom: 24,
    },
    summaryIcon: {
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: COLORS.surfaceVariant,
        justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    summaryTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
    summarySubtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
    summaryDivider: {
        width: '100%', height: 1,
        backgroundColor: COLORS.border, marginVertical: 18,
    },
    summaryRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        width: '100%', paddingVertical: 6,
    },
    summaryLabel: { fontSize: 14, color: COLORS.textSecondary },
    summaryAmount: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
    summaryDate: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
    label: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 8, marginTop: 16 },
    hint: { fontSize: 12, color: COLORS.textTertiary, marginBottom: 10 },
    input: { backgroundColor: COLORS.surface },
    uploadArea: {
        borderWidth: 2, borderColor: COLORS.border, borderStyle: 'dashed',
        borderRadius: 16, padding: 32, alignItems: 'center',
        justifyContent: 'center', backgroundColor: COLORS.surfaceVariant, minHeight: 180,
    },
    uploadIconCircle: {
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: '#EEF2FF', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
    },
    uploadText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
    uploadHint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 4 },
    previewImage: { width: '100%', height: 250, borderRadius: 12, resizeMode: 'cover' },
    changeBtn: { alignSelf: 'center', marginTop: 10 },
    changeBtnText: { color: COLORS.accent, fontWeight: '600', fontSize: 14 },
    submitContainer: {
        padding: 20, paddingBottom: 36,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1, borderTopColor: COLORS.border,
    },
    submitBtn: { borderRadius: 14 },
    submitBtnContent: { paddingVertical: 10 },
    submitBtnLabel: { fontSize: 16, fontWeight: '700' },
    submitNote: { textAlign: 'center', fontSize: 12, color: COLORS.textTertiary, marginTop: 12 },
    modeRow: {
        flexDirection: 'row' as const,
        gap: 12,
        marginBottom: 8,
    },
    modeOption: {
        flex: 1,
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        gap: 8,
        paddingVertical: 14,
        borderRadius: 14,
        backgroundColor: COLORS.surfaceVariant,
        borderWidth: 2,
        borderColor: COLORS.border,
    },
    modeOptionActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    modeText: {
        fontSize: 15,
        fontWeight: '600' as const,
        color: COLORS.textSecondary,
    },
    modeTextActive: {
        color: '#FFFFFF',
    },
    cashNote: {
        flexDirection: 'row' as const,
        alignItems: 'flex-start' as const,
        gap: 10,
        backgroundColor: '#EEF2FF',
        borderRadius: 14,
        padding: 16,
        marginTop: 16,
    },
    cashNoteText: {
        flex: 1,
        fontSize: 13,
        color: COLORS.textSecondary,
        lineHeight: 20,
    },
});
