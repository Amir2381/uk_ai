'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCap, User, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const ROLE_LABELS = {
    student: 'دانشجو',
    professor: 'استاد',
    staff: 'کارمند',
    admin: 'مدیر سامانه',
};

export default function Navbar() {
    const pathname = usePathname();
    const { user, logout } = useAuth();

    if (!user) return null;

    const roleLabel = ROLE_LABELS[user.role] || 'کاربر';
    const isProfileActive = pathname === '/profile';

    return (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-xs">
            <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 min-w-0 group"
                >
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:bg-blue-700 transition-colors">
                        <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <span className="block text-sm sm:text-base font-extrabold text-gray-900 truncate group-hover:text-blue-700 transition-colors">
                            پورتال راهنمای دانشگاه
                        </span>
                        <span className="hidden sm:block text-xs text-gray-500 truncate">
                            سامانه یکپارچه رویه‌های اداری
                        </span>
                    </div>
                </Link>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <Link
                        href="/profile"
                        title={
                            user.is_default_password
                                ? 'پنل کاربری (توصیه می‌شود رمز عبور پیش‌فرض خود را تغییر دهید)'
                                : 'مشاهده پنل کاربری'
                        }
                        className={`flex items-center gap-2.5 px-2.5 sm:px-3 py-1.5 rounded-xl border transition-colors ${isProfileActive
                                ? 'bg-blue-50 border-blue-300 text-blue-900'
                                : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-blue-50/60 hover:border-blue-200'
                            }`}
                    >
                        <div className="relative w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                            {user.is_default_password && (
                                <span
                                    aria-label="هشدار رمز عبور پیش‌فرض"
                                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white"
                                />
                            )}
                        </div>

                        <div className="text-right leading-tight max-w-[110px] sm:max-w-[160px]">
                            <p className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                                {user.full_name}
                            </p>
                            <p className="text-[11px] font-medium text-gray-500 truncate">
                                {roleLabel}
                            </p>
                        </div>
                    </Link>

                    <button
                        type="button"
                        onClick={logout}
                        aria-label="خروج از حساب کاربری"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">خروج</span>
                    </button>
                </div>
            </div>
        </header>
    );
}