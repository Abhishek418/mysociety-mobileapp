import { Platform } from 'react-native';
import { supabase } from './supabase';

// Determine the base URL based on the platform for local development
const getBaseUrl = () => {
    if (__DEV__) {
        if (Platform.OS === 'android') {
            // Use your machine's local IP for physical devices
            // 10.0.2.2 only works in the Android emulator
            return 'http://192.168.1.2:8080/api/v1';
        }
        return 'http://localhost:8080/api/v1';
    }
    // Production URL
    return 'https://api.mysociety.com/api/v1';
};

export const API_BASE_URL = getBaseUrl();

interface FetchOptions extends RequestInit {
    headers?: Record<string, string>;
}

export async function apiFetch<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${API_BASE_URL}${endpoint}`;

    const response = await fetch(url, {
        ...options,
        headers,
    });

    if (!response.ok) {
        let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
        try {
            // Clone the response so we can read the body twice if needed
            const responseClone = response.clone();
            const textData = await responseClone.text();
            
            try {
                const errorData = JSON.parse(textData);
                errorMessage = errorData.message || errorMessage;
            } catch (e) {
                // If it's not JSON but has text content (like our plain text 400 errors)
                if (textData && textData.trim().length > 0) {
                    errorMessage = textData;
                }
            }
        } catch (e) {
            // Ignore if we can't even read the text
        }
        throw new Error(errorMessage);
    }

    // Check if the response matches JSON content type
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
        return response.json() as Promise<T>;
    }

    return response.text() as unknown as Promise<T>;
}
