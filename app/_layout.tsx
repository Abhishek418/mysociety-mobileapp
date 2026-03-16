import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider, MD3DarkTheme, MD3LightTheme, adaptNavigationTheme } from 'react-native-paper';
import { QueryClientProvider } from '@tanstack/react-query';
import { useColorScheme } from 'react-native';
import { AuthProvider } from '../contexts/AuthContext';
import { queryClient } from '../lib/queryClient';
import { COLORS } from '../lib/constants';

const customLightTheme = {
    ...MD3LightTheme,
    colors: {
        ...MD3LightTheme.colors,
        primary: COLORS.primary,
        secondary: COLORS.accent,
        background: COLORS.background,
        surface: COLORS.surface,
    },
};

const customDarkTheme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: '#FFFFFF',
        secondary: COLORS.accentLight,
        background: '#0A0E1A',
        surface: '#1A1F2E',
    },
};

export default function RootLayout() {
    const colorScheme = useColorScheme();
    const theme = colorScheme === 'dark' ? customDarkTheme : customLightTheme;

    return (
        <QueryClientProvider client={queryClient}>
            <PaperProvider theme={theme}>
                <AuthProvider>
                    <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            animation: 'slide_from_right',
                        }}
                    >
                        <Stack.Screen name="index" />
                        <Stack.Screen name="login" />
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen
                            name="add-expense"
                            options={{
                                headerShown: true,
                                title: 'New Expense',
                                headerStyle: { backgroundColor: COLORS.surface },
                                headerTintColor: COLORS.textPrimary,
                                presentation: 'modal',
                            }}
                        />
                        <Stack.Screen
                            name="society-spend-chart"
                            options={{
                                headerShown: false,
                            }}
                        />
                        <Stack.Screen
                            name="maintenance-due"
                            options={{
                                headerShown: false,
                            }}
                        />
                        <Stack.Screen
                            name="submit-payment"
                            options={{
                                headerShown: true,
                                title: 'Submit Payment',
                                headerStyle: { backgroundColor: COLORS.surface },
                                headerTintColor: COLORS.textPrimary,
                                presentation: 'modal',
                            }}
                        />
                        <Stack.Screen
                            name="approve-payments"
                            options={{
                                headerShown: true,
                                title: 'Approve Payments',
                                headerStyle: { backgroundColor: COLORS.surface },
                                headerTintColor: COLORS.textPrimary,
                            }}
                        />
                        <Stack.Screen
                            name="admin-config"
                            options={{
                                headerShown: true,
                                title: 'Maintenance Config',
                                headerStyle: { backgroundColor: COLORS.surface },
                                headerTintColor: COLORS.textPrimary,
                            }}
                        />
                        <Stack.Screen
                            name="fund-analytics"
                            options={{ headerShown: false }}
                        />
                        <Stack.Screen
                            name="fund-audit"
                            options={{ headerShown: false }}
                        />
                    </Stack>
                </AuthProvider>
            </PaperProvider>
        </QueryClientProvider>
    );
}
