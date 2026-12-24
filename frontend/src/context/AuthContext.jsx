'use client';

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useMemo,
} from 'react';
import { useRouter } from 'next/navigation';
import {
    apiService,
    getStoredToken,
    setStoredToken,
    clearStoredToken,
    setUnauthorizedHandler,
} from '@/services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [isAuthLoading, setIsAuthLoading] = useState(true);

    const logout = useCallback(() => {
        clearStoredToken();
        setUser(null);
        router.replace('/login');
    }, [router]);

    const loginSession = useCallback((token, userData) => {
        setStoredToken(token);
        setUser(userData);
    }, []);

    const updateUser = useCallback((updatedUser) => {
        setUser(updatedUser);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            setUser(null);
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                router.replace('/login');
            }
        });

        return () => {
            setUnauthorizedHandler(null);
        };
    }, [router]);

    useEffect(() => {
        let isCancelled = false;

        const verifySession = async () => {
            const token = getStoredToken();
            if (!token) {
                if (!isCancelled) {
                    setUser(null);
                    setIsAuthLoading(false);
                }
                return;
            }

            try {
                const currentUser = await apiService.getMe();
                if (!isCancelled) {
                    setUser(currentUser);
                }
            } catch {
                clearStoredToken();
                if (!isCancelled) {
                    setUser(null);
                }
            } finally {
                if (!isCancelled) {
                    setIsAuthLoading(false);
                }
            }
        };

        verifySession();

        return () => {
            isCancelled = true;
        };
    }, []);

    const value = useMemo(
        () => ({
            user,
            isAuthenticated: Boolean(user),
            isAuthLoading,
            loginSession,
            logout,
            updateUser,
        }),
        [user, isAuthLoading, loginSession, logout, updateUser]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}