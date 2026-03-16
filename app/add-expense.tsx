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
import { Text, TextInput, Button, Switch } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAddExpense, uploadReceipt } from '../hooks/useExpenses';
import { COLORS, EXPENSE_CATEGORIES, TOTAL_FLATS, formatCurrency } from '../lib/constants';

export default function AddExpenseScreen() {
    const addExpense = useAddExpense();
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('');
    const [notes, setNotes] = useState('');
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [showCategoryPicker, setShowCategoryPicker] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [isDistributed, setIsDistributed] = useState(false);

    const perFlatShare = amount ? parseFloat(amount) / TOTAL_FLATS : 0;

    const selectedCategory = EXPENSE_CATEGORIES.find((c) => c.key === category);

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
        if (!title.trim()) {
            Alert.alert('Error', 'Please enter an expense title');
            return;
        }
        if (!amount || parseFloat(amount) <= 0) {
            Alert.alert('Error', 'Please enter a valid amount');
            return;
        }
        if (!category) {
            Alert.alert('Error', 'Please select a category');
            return;
        }

        setSubmitting(true);
        try {
            let receiptUrl: string | undefined;
            if (imageUri) {
                const url = await uploadReceipt(imageUri, `receipt_${Date.now()}.jpg`);
                if (url) receiptUrl = url;
            }

            await addExpense.mutateAsync({
                title: title.trim(),
                amount: parseFloat(amount),
                category,
                description: notes.trim() || undefined,
                expenseDate: new Date().toISOString().split('T')[0],
                receiptUrl: receiptUrl,
                isDistributed: isDistributed,
            });

            Alert.alert('Success', 'Expense added successfully!', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error: any) {
            Alert.alert('Error', error?.message || 'Failed to add expense');
        } finally {
            setSubmitting(false);
        }
    };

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
                {/* Expense Title */}
                <Text style={styles.label}>Expense Title</Text>
                <TextInput
                    value={title}
                    onChangeText={setTitle}
                    mode="outlined"
                    placeholder="e.g. Monthly Software Subscription"
                    style={styles.input}
                    outlineColor={COLORS.border}
                    activeOutlineColor={COLORS.primary}
                    placeholderTextColor={COLORS.textTertiary}
                />

                {/* Amount */}
                <Text style={styles.label}>Amount</Text>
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

                {/* Category */}
                <Text style={styles.label}>Category</Text>
                <TouchableOpacity
                    style={styles.categorySelector}
                    onPress={() => setShowCategoryPicker(!showCategoryPicker)}
                >
                    <Text
                        style={[
                            styles.categorySelectorText,
                            category && { color: COLORS.textPrimary },
                        ]}
                    >
                        {selectedCategory ? selectedCategory.label : 'Select category'}
                    </Text>
                    <Ionicons
                        name={showCategoryPicker ? 'chevron-up' : 'chevron-down'}
                        size={18}
                        color={COLORS.textTertiary}
                    />
                </TouchableOpacity>

                {showCategoryPicker && (
                    <View style={styles.categoryGrid}>
                        {EXPENSE_CATEGORIES.map((cat) => (
                            <TouchableOpacity
                                key={cat.key}
                                style={[
                                    styles.categoryChip,
                                    category === cat.key && {
                                        backgroundColor: cat.color + '20',
                                        borderColor: cat.color,
                                    },
                                ]}
                                onPress={() => {
                                    setCategory(cat.key);
                                    setShowCategoryPicker(false);
                                }}
                            >
                                <Ionicons name={cat.icon as any} size={16} color={cat.color} />
                                <Text
                                    style={[
                                        styles.categoryChipText,
                                        category === cat.key && { color: cat.color },
                                    ]}
                                >
                                    {cat.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Receipt */}
                <Text style={styles.label}>Receipt</Text>
                <TouchableOpacity style={styles.uploadArea} onPress={pickImage}>
                    {imageUri ? (
                        <Image source={{ uri: imageUri }} style={styles.previewImage} />
                    ) : (
                        <>
                            <Ionicons name="cloud-upload-outline" size={32} color={COLORS.textTertiary} />
                            <Text style={styles.uploadText}>Upload Receipt Image</Text>
                            <Text style={styles.uploadHint}>PNG, JPG or PDF up to 10MB</Text>
                        </>
                    )}
                </TouchableOpacity>

                {/* Distribute Among Residents Toggle */}
                <View style={styles.distributeRow}>
                    <View style={styles.distributeInfo}>
                        <Text style={styles.label}>Distribute Among Residents</Text>
                        <Text style={styles.distributeHint}>
                            Split this expense equally among all {TOTAL_FLATS} flats
                        </Text>
                    </View>
                    <Switch
                        value={isDistributed}
                        onValueChange={setIsDistributed}
                        color={COLORS.accent}
                    />
                </View>
                {isDistributed && amount && parseFloat(amount) > 0 && (
                    <View style={styles.shareCard}>
                        <Ionicons name="people" size={18} color={COLORS.accent} />
                        <Text style={styles.shareText}>
                            Each flat pays: {formatCurrency(Math.ceil(perFlatShare))}
                        </Text>
                    </View>
                )}

                {/* Notes */}
                <Text style={styles.label}>Notes (Optional)</Text>
                <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    mode="outlined"
                    placeholder="Provide additional context..."
                    multiline
                    numberOfLines={4}
                    style={[styles.input, { minHeight: 100 }]}
                    outlineColor={COLORS.border}
                    activeOutlineColor={COLORS.primary}
                    placeholderTextColor={COLORS.textTertiary}
                />
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.submitContainer}>
                <Button
                    mode="contained"
                    onPress={handleSubmit}
                    loading={submitting}
                    disabled={submitting}
                    style={styles.submitBtn}
                    contentStyle={styles.submitBtnContent}
                    buttonColor={COLORS.primary}
                    labelStyle={styles.submitBtnLabel}
                    icon={({ size, color }) => (
                        <Ionicons name="checkmark-circle" size={20} color={color} />
                    )}
                >
                    Submit Expense
                </Button>
                <Text style={styles.submitNote}>
                    This entry will be sent to the finance department for approval.
                </Text>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scroll: {
        flex: 1,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 40,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textPrimary,
        marginBottom: 8,
        marginTop: 16,
    },
    input: {
        backgroundColor: COLORS.surface,
    },
    categorySelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: COLORS.surface,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    categorySelectorText: {
        fontSize: 14,
        color: COLORS.textTertiary,
    },
    categoryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 10,
    },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: COLORS.surfaceVariant,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    categoryChipText: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textSecondary,
    },
    uploadArea: {
        borderWidth: 2,
        borderColor: COLORS.border,
        borderStyle: 'dashed',
        borderRadius: 14,
        padding: 28,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.surfaceVariant,
        minHeight: 140,
    },
    uploadText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginTop: 10,
    },
    uploadHint: {
        fontSize: 12,
        color: COLORS.textTertiary,
        marginTop: 4,
    },
    previewImage: {
        width: '100%',
        height: 200,
        borderRadius: 10,
        resizeMode: 'cover',
    },
    submitContainer: {
        padding: 20,
        paddingBottom: 36,
        backgroundColor: COLORS.surface,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
    },
    submitBtn: {
        borderRadius: 14,
    },
    submitBtnContent: {
        paddingVertical: 10,
    },
    submitBtnLabel: {
        fontSize: 16,
        fontWeight: '700',
    },
    submitNote: {
        textAlign: 'center',
        fontSize: 12,
        color: COLORS.textTertiary,
        marginTop: 12,
    },
    distributeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
    },
    distributeInfo: { flex: 1 },
    distributeHint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
    shareCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#EEF2FF',
        borderRadius: 12,
        padding: 14,
        marginTop: 10,
    },
    shareText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
});
