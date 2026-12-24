'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    User,
    Bookmark,
    Flag,
    Settings,
    ShieldAlert,
    CheckCircle2,
    Clock,
    Trash2,
    ChevronLeft,
    ArrowRight,
    AlertCircle,
    RefreshCw,
    MessageSquare,
    Calendar,
    Lock,
    Eye,
    EyeOff,
    Loader2,
    BadgeCheck,
    FileText,
} from 'lucide-react';
import { apiService } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import Toast from '@/components/Toast';

const ROLE_LABELS = {
    student: 'دانشجو',
    professor: 'استاد',
    staff: 'کارمند',
    admin: 'مدیر سامانه',
};

const REPORT_TYPE_LABELS = {
    staff_absent: 'غیبت / مرخصی کارمند',
    location_changed: 'تغییر مکان یا اتاق',
    hours_changed: 'تغییر ساعت کاری',
    docs_changed: 'تغییر مدارک لازم',
    other: 'سایر موارد',
};

const REPORT_STATUS_META = {
    open: {
        label: 'در انتظار بررسی',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    verified: {
        label: 'تأییدشده',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    resolved: {
        label: 'حل‌شده',
        className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
};

function formatPersianDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
}

function extractErrorMessage(err, fallbackMessage) {
    const detail = err?.response?.data?.detail;
    if (typeof detail === 'string') {
        return detail;
    }
    if (Array.isArray(detail) && detail.length > 0 && detail[0]?.msg) {
        return detail[0].msg;
    }
    return fallbackMessage;
}

function BookmarksTab({
    bookmarks,
    isLoading,
    error,
    removingId,
    onRetry,
    onRemove,
}) {
    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
                {[1, 2].map((item) => (
                    <div
                        key={item}
                        className="bg-white border border-gray-200 rounded-2xl p-5"
                    >
                        <div className="h-5 bg-gray-200 rounded-full w-24 mb-3" />
                        <div className="h-5 bg-gray-200 rounded w-3/4 mb-4" />
                        <div className="h-9 bg-gray-100 rounded-xl w-full" />
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-gray-700 mb-4">{error}</p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 bg-blue-600 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                >
                    <RefreshCw className="w-4 h-4" />
                    <span>تلاش مجدد</span>
                </button>
            </div>
        );
    }

    if (bookmarks.length === 0) {
        return (
            <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
                    <Bookmark className="w-7 h-7" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">
                    هنوز رویه‌ای را نشان نکرده‌اید
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed mb-6">
                    برای دسترسی سریع‌تر به رویه‌های پرکاربرد خود، می‌توانید در صفحه هر رویه دکمه «نشان کردن» را بزنید.
                </p>
                <Link className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors" href="/">
                    <ArrowRight className="w-4 h-4" />
                    <span>مشاهده رویه‌ها در صفحه اصلی</span>
                </Link>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {bookmarks.map((bookmark) => {
                const proc = bookmark.procedure;
                const isRemoving = removingId === bookmark.procedure_id;
                const savedDate = formatPersianDate(bookmark.created_at);

                return (
                    <div
                        key={bookmark.id}
                        className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs hover:border-blue-200 transition-all flex flex-col justify-between gap-4"
                    >
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                                    {proc?.category || 'عمومی'}
                                </span>
                                {savedDate && (
                                    <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {savedDate}
                                    </span>
                                )}
                            </div>

                            <Link className="block text-base font-bold text-gray-900 hover:text-blue-700 transition-colors leading-snug" href="{`/procedures/${bookmark.procedure_id}`}">
                                {proc?.title || `رویه شماره ${bookmark.procedure_id}`}
                            </Link>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
                            <Link className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-800 transition-colors" href="{`/procedures/${bookmark.procedure_id}`}">
                                <span>مشاهده جزئیات</span>
                                <ChevronLeft className="w-4 h-4" />
                            </Link>

                            <button
                                type="button"
                                onClick={() => onRemove(bookmark.procedure_id)}
                                disabled={isRemoving}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isRemoving ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>حذف نشان</span>
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function MyReportsTab({ reports, isLoading, error, onRetry }) {
    if (isLoading) {
        return (
            <div className="space-y-4 animate-pulse">
                {[1, 2].map((item) => (
                    <div
                        key={item}
                        className="bg-white border border-gray-200 rounded-2xl p-5"
                    >
                        <div className="h-5 bg-gray-200 rounded w-1/3 mb-3" />
                        <div className="h-4 bg-gray-100 rounded w-full mb-2" />
                        <div className="h-4 bg-gray-100 rounded w-2/3" />
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center">
                <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-gray-700 mb-4">{error}</p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 bg-blue-600 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                >
                    <RefreshCw className="w-4 h-4" />
                    <span>تلاش مجدد</span>
                </button>
            </div>
        );
    }

    if (reports.length === 0) {
        return (
            <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                    <Flag className="w-7 h-7" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2">
                    هنوز گزارشی ثبت نکرده‌اید
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                    اگر در هر رویه یا اطلاعات کارمندان تغییری مشاهده کردید، با ثبت گزارش به به‌روز ماندن سامانه کمک کنید.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {reports.map((report) => {
                const typeLabel =
                    REPORT_TYPE_LABELS[report.report_type] || 'گزارش تغییر';
                const statusMeta = REPORT_STATUS_META[report.status] || {
                    label: report.status,
                    className: 'bg-gray-100 text-gray-700 border-gray-200',
                };
                const createdDate = formatPersianDate(report.created_at);
                const repliedDate = formatPersianDate(report.replied_at);

                return (
                    <div
                        key={report.id}
                        className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-3"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-lg">
                                    <Flag className="w-3.5 h-3.5 text-amber-700" />
                                    {typeLabel}
                                </span>

                                <span
                                    className={`inline-flex items-center gap-1 text-xs font-semibold border px-2.5 py-1 rounded-full ${statusMeta.className}`}
                                >
                                    {report.status === 'verified' ? (
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : (
                                        <Clock className="w-3.5 h-3.5" />
                                    )}
                                    {statusMeta.label}
                                </span>
                            </div>

                            {createdDate && (
                                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                    <Calendar className="w-3.5 h-3.5" />
                                    {createdDate}
                                </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-700">
                            {report.procedure_title && (
                                <Link className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold px-2.5 py-1 rounded-lg transition-colors" href="{`/procedures/${report.procedure_id}`}">
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>رویه: {report.procedure_title}</span>
                                </Link>
                            )}

                            {report.staff_name && (
                                <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-800 font-semibold px-2.5 py-1 rounded-lg">
                                    <User className="w-3.5 h-3.5 text-gray-500" />
                                    <span>کارمند: {report.staff_name}</span>
                                </span>
                            )}
                        </div>

                        {report.description && (
                            <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 border border-gray-100 rounded-xl p-3.5">
                                {report.description}
                            </p>
                        )}

                        {report.admin_reply ? (
                            <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                                        <MessageSquare className="w-4 h-4 text-emerald-600" />
                                        <span>پاسخ مدیر سامانه</span>
                                    </div>
                                    {repliedDate && (
                                        <span className="text-xs text-emerald-700">
                                            {repliedDate}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-emerald-950 leading-relaxed">
                                    {report.admin_reply}
                                </p>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1.5 text-xs text-gray-500 pt-1">
                                <Clock className="w-3.5 h-3.5 text-gray-400" />
                                <span>در انتظار بررسی و پاسخ مدیر سامانه</span>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function AccountSettingsTab({ user, onUserUpdated, onNotify }) {
    const [newUsername, setNewUsername] = useState(user?.username || '');
    const [usernameError, setUsernameError] = useState(null);
    const [isSavingUsername, setIsSavingUsername] = useState(false);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [passwordError, setPasswordError] = useState(null);
    const [isSavingPassword, setIsSavingPassword] = useState(false);

    const handleUsernameSubmit = async (event) => {
        event.preventDefault();

        if (!newUsername) {
            setUsernameError('لطفاً نام کاربری جدید را وارد کنید.');
            return;
        }
        if (/\s/.test(newUsername)) {
            setUsernameError('نام کاربری نباید شامل فاصله خالی باشد.');
            return;
        }
        if (newUsername.length < 4) {
            setUsernameError('نام کاربری باید حداقل ۴ کاراکتر باشد.');
            return;
        }
        if (!/^[A-Za-z0-9_.]+$/.test(newUsername)) {
            setUsernameError(
                'نام کاربری فقط می‌تواند شامل حروف انگلیسی، اعداد، زیرخط (_) و نقطه (.) باشد.'
            );
            return;
        }
        if (newUsername === user.username) {
            setUsernameError('نام کاربری جدید با نام کاربری فعلی شما یکسان است.');
            return;
        }

        setUsernameError(null);
        setIsSavingUsername(true);

        try {
            const updatedUser = await apiService.changeUsername(newUsername);
            onUserUpdated(updatedUser);
            setNewUsername(updatedUser.username);
            onNotify({
                message: 'نام کاربری شما با موفقیت به‌روزرسانی شد.',
                type: 'success',
            });
        } catch (err) {
            const message = extractErrorMessage(
                err,
                'خطا در تغییر نام کاربری. لطفاً دوباره تلاش کنید.'
            );
            setUsernameError(message);
            onNotify({ message, type: 'error' });
        } finally {
            setIsSavingUsername(false);
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        if (!currentPassword) {
            setPasswordError('لطفاً رمز عبور فعلی خود را وارد کنید.');
            return;
        }
        if (newPassword.length < 6) {
            setPasswordError('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError('تکرار رمز عبور جدید با رمز عبور جدید مطابقت ندارد.');
            return;
        }
        if (currentPassword === newPassword) {
            setPasswordError('رمز عبور جدید نباید با رمز عبور فعلی یکسان باشد.');
            return;
        }

        setPasswordError(null);
        setIsSavingPassword(true);

        try {
            const updatedUser = await apiService.changePassword({
                current_password: currentPassword,
                new_password: newPassword,
            });
            onUserUpdated(updatedUser);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setShowCurrent(false);
            setShowNew(false);
            setShowConfirm(false);
            onNotify({
                message: 'رمز عبور شما با موفقیت تغییر یافت.',
                type: 'success',
            });
        } catch (err) {
            const message = extractErrorMessage(
                err,
                'خطا در تغییر رمز عبور. لطفاً دوباره تلاش کنید.'
            );
            setPasswordError(message);
            onNotify({ message, type: 'error' });
        } finally {
            setIsSavingPassword(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">
                            تغییر نام کاربری
                        </h3>
                        <p className="text-xs text-gray-500">
                            نام کاربری فعلی:{' '}
                            <span dir="ltr" className="font-mono font-bold text-gray-700">
                                {user.username}
                            </span>
                        </p>
                    </div>
                </div>

                <form onSubmit={handleUsernameSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="new-username"
                            className="block text-sm font-bold text-gray-800 mb-1.5"
                        >
                            نام کاربری جدید
                        </label>
                        <input
                            id="new-username"
                            type="text"
                            dir="ltr"
                            value={newUsername}
                            onChange={(e) => {
                                setNewUsername(e.target.value);
                                if (usernameError) setUsernameError(null);
                            }}
                            disabled={isSavingUsername}
                            placeholder="مثلاً: ali_rezaei"
                            className="w-full py-3 px-4 text-left text-sm text-gray-900 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none disabled:bg-gray-100"
                        />
                        <p className="text-xs text-gray-500 mt-1.5">
                            حداقل ۴ کاراکتر؛ فقط حروف انگلیسی، اعداد، زیرخط (_) و نقطه (.)
                        </p>
                    </div>

                    {usernameError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 flex items-start gap-2 text-xs font-semibold">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{usernameError}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSavingUsername}
                        className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        {isSavingUsername && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                            {isSavingUsername ? 'در حال ذخیره...' : 'ذخیره نام کاربری جدید'}
                        </span>
                    </button>
                </form>
            </div>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
                <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Lock className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-gray-900">
                            تغییر رمز عبور
                        </h3>
                        <p className="text-xs text-gray-500">
                            برای امنیت بیشتر، از رمزی غیر از کدملی استفاده کنید
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="current-password"
                            className="block text-sm font-bold text-gray-800 mb-1.5"
                        >
                            رمز عبور فعلی
                        </label>
                        <div className="relative">
                            <input
                                id="current-password"
                                type={showCurrent ? 'text' : 'password'}
                                dir="ltr"
                                autoComplete="current-password"
                                value={currentPassword}
                                onChange={(e) => {
                                    setCurrentPassword(e.target.value);
                                    if (passwordError) setPasswordError(null);
                                }}
                                disabled={isSavingPassword}
                                className="w-full py-3 pr-4 pl-11 text-left text-sm text-gray-900 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none disabled:bg-gray-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrent((prev) => !prev)}
                                aria-label={showCurrent ? 'مخفی کردن' : 'نمایش'}
                                className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                {showCurrent ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="new-password"
                            className="block text-sm font-bold text-gray-800 mb-1.5"
                        >
                            رمز عبور جدید
                        </label>
                        <div className="relative">
                            <input
                                id="new-password"
                                type={showNew ? 'text' : 'password'}
                                dir="ltr"
                                autoComplete="new-password"
                                value={newPassword}
                                onChange={(e) => {
                                    setNewPassword(e.target.value);
                                    if (passwordError) setPasswordError(null);
                                }}
                                disabled={isSavingPassword}
                                className="w-full py-3 pr-4 pl-11 text-left text-sm text-gray-900 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none disabled:bg-gray-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNew((prev) => !prev)}
                                aria-label={showNew ? 'مخفی کردن' : 'نمایش'}
                                className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                {showNew ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            حداقل ۶ کاراکتر و متفاوت از رمز فعلی
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="confirm-password"
                            className="block text-sm font-bold text-gray-800 mb-1.5"
                        >
                            تکرار رمز عبور جدید
                        </label>
                        <div className="relative">
                            <input
                                id="confirm-password"
                                type={showConfirm ? 'text' : 'password'}
                                dir="ltr"
                                autoComplete="new-password"
                                value={confirmPassword}
                                onChange={(e) => {
                                    setConfirmPassword(e.target.value);
                                    if (passwordError) setPasswordError(null);
                                }}
                                disabled={isSavingPassword}
                                className="w-full py-3 pr-4 pl-11 text-left text-sm text-gray-900 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none disabled:bg-gray-100"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm((prev) => !prev)}
                                aria-label={showConfirm ? 'مخفی کردن' : 'نمایش'}
                                className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                {showConfirm ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    {passwordError && (
                        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 flex items-start gap-2 text-xs font-semibold">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{passwordError}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSavingPassword}
                        className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        {isSavingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>
                            {isSavingPassword ? 'در حال تغییر رمز...' : 'تغییر رمز عبور'}
                        </span>
                    </button>
                </form>
            </div>
        </div>
    );
}

export default function ProfilePage() {
    const { user, updateUser } = useAuth();

    const [activeTab, setActiveTab] = useState('bookmarks');
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoadingBookmarks, setIsLoadingBookmarks] = useState(true);
    const [bookmarksError, setBookmarksError] = useState(null);
    const [removingBookmarkId, setRemovingBookmarkId] = useState(null);

    const [myReports, setMyReports] = useState([]);
    const [isLoadingReports, setIsLoadingReports] = useState(true);
    const [reportsError, setReportsError] = useState(null);

    const [reloadCounter, setReloadCounter] = useState(0);
    const [toast, setToast] = useState(null);

    const handleNotify = useCallback(({ message, type }) => {
        setToast({ id: Date.now(), message, type });
    }, []);

    const handleCloseToast = useCallback(() => {
        setToast(null);
    }, []);

    useEffect(() => {
        if (!user) return;

        let isCancelled = false;

        const loadProfileData = async () => {
            const [bookmarksResult, reportsResult] = await Promise.allSettled([
                apiService.getBookmarks(),
                apiService.getMyReports(),
            ]);

            if (isCancelled) return;

            if (bookmarksResult.status === 'fulfilled') {
                setBookmarks(bookmarksResult.value);
                setBookmarksError(null);
            } else {
                setBookmarksError('خطا در دریافت رویه‌های نشان‌شده. لطفاً دوباره تلاش کنید.');
            }
            setIsLoadingBookmarks(false);

            if (reportsResult.status === 'fulfilled') {
                setMyReports(reportsResult.value);
                setReportsError(null);
            } else {
                setReportsError('خطا در دریافت لیست گزارش‌های شما. لطفاً دوباره تلاش کنید.');
            }
            setIsLoadingReports(false);
        };

        loadProfileData();

        return () => {
            isCancelled = true;
        };
    }, [user, reloadCounter]);

    const handleRetryBookmarks = () => {
        setIsLoadingBookmarks(true);
        setBookmarksError(null);
        setReloadCounter((prev) => prev + 1);
    };

    const handleRetryReports = () => {
        setIsLoadingReports(true);
        setReportsError(null);
        setReloadCounter((prev) => prev + 1);
    };

    const handleRemoveBookmark = async (procedureId) => {
        if (removingBookmarkId !== null) return;
        setRemovingBookmarkId(procedureId);

        try {
            await apiService.removeBookmark(procedureId);
            setBookmarks((prev) =>
                prev.filter((item) => item.procedure_id !== procedureId)
            );
            handleNotify({
                message: 'رویه از فهرست نشان‌شده‌های شما حذف شد.',
                type: 'success',
            });
        } catch {
            handleNotify({
                message: 'خطا در حذف نشان. لطفاً دوباره تلاش کنید.',
                type: 'error',
            });
        } finally {
            setRemovingBookmarkId(null);
        }
    };

    const reviewedReportsCount = useMemo(
        () =>
            myReports.filter(
                (report) =>
                    report.status === 'verified' ||
                    report.status === 'resolved' ||
                    Boolean(report.admin_reply)
            ).length,
        [myReports]
    );

    if (!user) return null;

    const roleLabel = ROLE_LABELS[user.role] || 'کاربر';

    const tabs = [
        {
            id: 'bookmarks',
            label: 'رویه‌های نشان‌شده',
            count: bookmarks.length,
            icon: Bookmark,
        },
        {
            id: 'reports',
            label: 'گزارش‌های من',
            count: myReports.length,
            icon: Flag,
        },
        {
            id: 'settings',
            label: 'تنظیمات حساب و امنیت',
            count: null,
            icon: Settings,
        },
    ];

    return (
        <main className="min-h-screen bg-gray-50 py-8 px-4 pb-16">
            <div className="max-w-5xl mx-auto space-y-6">
                {user.is_default_password && (
                    <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                <ShieldAlert className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-sm sm:text-base font-bold text-amber-950">
                                    توصیه امنیتی: تغییر رمز عبور پیش‌فرض
                                </h2>
                                <p className="text-xs sm:text-sm text-amber-900 mt-0.5 leading-relaxed">
                                    شما همچنان از رمز عبور پیش‌فرض (کدملی) استفاده می‌کنید. برای حفظ امنیت حساب خود، رمز عبور جدیدی تنظیم کنید.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setActiveTab('settings')}
                            className="inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition-colors cursor-pointer shrink-0"
                        >
                            <Settings className="w-4 h-4" />
                            <span>تغییر رمز عبور</span>
                        </button>
                    </div>
                )}

                <section className="bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden">
                    <div className="bg-gradient-to-l from-blue-600 to-blue-700 p-6 sm:p-8 text-white">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
                                    <User className="w-8 h-8 text-white" />
                                </div>

                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h1 className="text-xl sm:text-2xl font-extrabold">
                                            {user.full_name}
                                        </h1>
                                        <span className="inline-flex items-center gap-1 bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">
                                            <BadgeCheck className="w-3.5 h-3.5" />
                                            {roleLabel}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-blue-100 mt-1.5">
                                        <span>
                                            شناسه دانشگاهی:{' '}
                                            <strong dir="ltr" className="font-mono text-white">
                                                {user.university_id}
                                            </strong>
                                        </span>
                                        <span>
                                            نام کاربری:{' '}
                                            <strong dir="ltr" className="font-mono text-white">
                                                {user.username}
                                            </strong>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <Link className="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors w-fit" href="/">
                                <ArrowRight className="w-4 h-4" />
                                <span>بازگشت به صفحه اصلی</span>
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-gray-100 bg-white">
                        <div className="p-5 flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                                <Bookmark className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-500">
                                    رویه‌های نشان‌شده
                                </p>
                                <p className="text-xl font-extrabold text-gray-900 mt-0.5">
                                    {isLoadingBookmarks ? '...' : bookmarks.length}
                                </p>
                            </div>
                        </div>

                        <div className="p-5 flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                <Flag className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-500">
                                    کل گزارش‌های من
                                </p>
                                <p className="text-xl font-extrabold text-gray-900 mt-0.5">
                                    {isLoadingReports ? '...' : myReports.length}
                                </p>
                            </div>
                        </div>

                        <div className="p-5 flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-500">
                                    تأییدشده / پاسخ‌داده‌شده
                                </p>
                                <p className="text-xl font-extrabold text-gray-900 mt-0.5">
                                    {isLoadingReports ? '...' : reviewedReportsCount}
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="flex flex-wrap items-center gap-2 bg-white border border-gray-200 rounded-2xl p-2 shadow-xs">
                    {tabs.map((tab) => {
                        const IconComponent = tab.icon;
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${isActive
                                        ? 'bg-blue-600 text-white shadow-xs'
                                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                    }`}
                            >
                                <IconComponent className="w-4 h-4 shrink-0" />
                                <span>{tab.label}</span>
                                {tab.count !== null && (
                                    <span
                                        className={`text-xs px-2 py-0.5 rounded-full ${isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-gray-100 text-gray-600'
                                            }`}
                                    >
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <section>
                    {activeTab === 'bookmarks' && (
                        <BookmarksTab bookmarks="{bookmarks}" error="{bookmarksError}" isLoading="{isLoadingBookmarks}" onRemove="{handleRemoveBookmark}" onRetry="{handleRetryBookmarks}" removingId="{removingBookmarkId}" />
                    )}

                    {activeTab === 'reports' && (
                        <MyReportsTab error="{reportsError}" isLoading="{isLoadingReports}" onRetry="{handleRetryReports}" reports="{myReports}" />
                    )}

                    {activeTab === 'settings' && (
                        <AccountSettingsTab onNotify="{handleNotify}" onUserUpdated="{updateUser}" user="{user}" />
                    )}
                </section>
            </div>

            {toast && (
                <Toast key="{toast.id}" message="{toast.message}" onClose="{handleCloseToast}" type="{toast.type}" />
            )}
        </main>
    );
}