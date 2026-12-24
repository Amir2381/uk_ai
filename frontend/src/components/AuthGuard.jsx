'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Navbar from './Navbar';

function FullPageLoader({ message = 'در حال بررسی نشست کاربری...' }) {
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md mb-4">
                <GraduationCap className="w-8 h-8" />
            </div>
            <div className="flex items-center gap-2 text-gray-700">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                <p className="text-sm font-semibold">{message}</p>
            </div>
        </div>
    );
}

export default function AuthGuard({ children }) {
    const pathname = usePathname();
    const router = useRouter();
    const { isAuthenticated, isAuthLoading } = useAuth();

    const isLoginPage = pathname === '/login';

    useEffect(() => {
        if (isAuthLoading) return;

        if (!isAuthenticated && !isLoginPage) {
            router.replace('/login');
            return;
        }

        if (isAuthenticated && isLoginPage) {
            router.replace('/');
        }
    }, [isAuthenticated, isAuthLoading, isLoginPage, router]);

    if (isAuthLoading) {
        return <FullPageLoader />;
    }

    if (!isAuthenticated && !isLoginPage) {
        return <FullPageLoader message="در حال انتقال به صفحه ورود..." />;
    }

    if (isAuthenticated && isLoginPage) {
        return <FullPageLoader message="در حال انتقال به صفحه اصلی..." />;
    }

    if (isLoginPage) {
        return <>{children}</>;
    }

    return (
        <>
            <Navbar />
            <div className="flex-1">{children}</div>
        </>
    );
}