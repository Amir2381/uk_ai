'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
    GraduationCap,
    User,
    Lock,
    Eye,
    EyeOff,
    RefreshCw,
    ShieldCheck,
    Info,
    AlertCircle,
    Loader2,
} from 'lucide-react';
import { apiService } from '@/services/api';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
    const router = useRouter();
    const { loginSession } = useAuth();

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [captcha, setCaptcha] = useState(null);
    const [captchaCode, setCaptchaCode] = useState('');
    const [isCaptchaLoading, setIsCaptchaLoading] = useState(true);
    const [captchaError, setCaptchaError] = useState(null);
    const [refreshRotation, setRefreshRotation] = useState(0);

    const [errorMessage, setErrorMessage] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const captchaInputRef = useRef(null);
    const captchaRequestIdRef = useRef(0);

    useEffect(() => {
        let isCancelled = false;
        const currentRequestId = captchaRequestIdRef.current + 1;
        captchaRequestIdRef.current = currentRequestId;

        const loadInitialCaptcha = async () => {
            try {
                const data = await apiService.getCaptcha();
                if (!isCancelled && captchaRequestIdRef.current === currentRequestId) {
                    setCaptcha(data);
                    setCaptchaError(null);
                }
            } catch {
                if (!isCancelled && captchaRequestIdRef.current === currentRequestId) {
                    setCaptchaError('خطا در دریافت کد امنیتی. لطفاً دوباره تلاش کنید.');
                }
            } finally {
                if (!isCancelled && captchaRequestIdRef.current === currentRequestId) {
                    setIsCaptchaLoading(false);
                }
            }
        };

        loadInitialCaptcha();

        return () => {
            isCancelled = true;
        };
    }, []);

    const fetchNewCaptcha = async (shouldFocusInput = false) => {
        const currentRequestId = captchaRequestIdRef.current + 1;
        captchaRequestIdRef.current = currentRequestId;

        setIsCaptchaLoading(true);
        setCaptchaError(null);
        setCaptchaCode('');

        try {
            const data = await apiService.getCaptcha();
            if (captchaRequestIdRef.current === currentRequestId) {
                setCaptcha(data);
                if (shouldFocusInput) {
                    captchaInputRef.current?.focus();
                }
            }
        } catch {
            if (captchaRequestIdRef.current === currentRequestId) {
                setCaptchaError('خطا در دریافت کد امنیتی. لطفاً دوباره تلاش کنید.');
            }
        } finally {
            if (captchaRequestIdRef.current === currentRequestId) {
                setIsCaptchaLoading(false);
            }
        }
    };

    const handleRefreshCaptcha = () => {
        setRefreshRotation((prev) => prev + 360);
        fetchNewCaptcha(true);
    };

    const handleCaptchaCodeChange = (event) => {
        const cleaned = event.target.value.replace(/[^0-9۰-۹٠-٩]/g, '');
        setCaptchaCode(cleaned);
        if (errorMessage) setErrorMessage(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedUsername = username.trim();
        const trimmedCode = captchaCode.trim();

        if (!trimmedUsername || !password) {
            setErrorMessage(
                'لطفاً شماره دانشجویی / کد پرسنلی و رمز عبور خود را وارد کنید.'
            );
            return;
        }

        if (!captcha?.captcha_id) {
            setErrorMessage('کد امنیتی بارگذاری نشده است. لطفاً آن را مجدداً دریافت کنید.');
            return;
        }

        if (trimmedCode.length < 5) {
            setErrorMessage('لطفاً کد امنیتی ۵ رقمی داخل تصویر را کامل وارد کنید.');
            captchaInputRef.current?.focus();
            return;
        }

        setIsSubmitting(true);
        setErrorMessage(null);

        try {
            const data = await apiService.login({
                username: trimmedUsername,
                password,
                captcha_id: captcha.captcha_id,
                captcha_code: trimmedCode,
            });
            loginSession(data.access_token, data.user);
            router.replace('/');
        } catch (err) {
            const status = err?.response?.status;
            const detail = err?.response?.data?.detail;

            if (typeof detail === 'string') {
                setErrorMessage(detail);
            } else {
                setErrorMessage(
                    'خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.'
                );
            }

            if (status === 400 || status === 401) {
                setRefreshRotation((prev) => prev + 360);
                fetchNewCaptcha(true);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-gradient-to-b from-blue-50 via-gray-50 to-gray-100 flex items-center justify-center px-4 py-10">
            <div className="w-full max-w-md">
                <div className="bg-white border border-gray-200 rounded-3xl shadow-lg overflow-hidden">
                    <div className="bg-gradient-to-l from-blue-600 to-blue-700 px-6 py-7 text-white text-center">
                        <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center mx-auto mb-3.5 shadow-sm">
                            <GraduationCap className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                            ورود به پورتال راهنمای دانشگاه
                        </h1>
                        <p className="text-xs sm:text-sm text-blue-100 mt-1.5">
                            سامانه اختصاصی دانشجویان، اساتید و کارکنان دانشگاه
                        </p>
                    </div>

                    <div className="p-6 sm:p-7">
                        <div className="mb-6 bg-blue-50/80 border border-blue-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-right">
                            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                            <p className="text-xs sm:text-sm text-blue-900 leading-relaxed">
                                شناسه ثابت ورود شما برابر با{' '}
                                <span className="font-bold">
                                    شماره دانشجویی (یا کد پرسنلی)
                                </span>{' '}
                                و رمز عبور اولیه شما برابر با{' '}
                                <span className="font-bold">کدملی</span> است.
                            </p>
                        </div>

                        {errorMessage && (
                            <div
                                role="alert"
                                className="mb-5 bg-red-50 border border-red-200 text-red-800 rounded-2xl p-3.5 flex items-start gap-2.5 text-right"
                            >
                                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm font-semibold leading-relaxed">
                                    {errorMessage}
                                </p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="login-username"
                                    className="block text-sm font-bold text-gray-800 mb-1.5"
                                >
                                    شماره دانشجویی / کد پرسنلی
                                </label>
                                <div className="relative">
                                    <input
                                        id="login-username"
                                        type="text"
                                        dir="ltr"
                                        autoComplete="username"
                                        value={username}
                                        onChange={(e) => {
                                            setUsername(e.target.value);
                                            if (errorMessage) setErrorMessage(null);
                                        }}
                                        disabled={isSubmitting}
                                        placeholder="401123456"
                                        className="w-full py-3 pr-11 pl-4 text-left text-sm text-gray-900 caret-slate-900 bg-slate-50/70 hover:bg-white focus:bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 outline-none transition-all disabled:bg-gray-100"
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none">
                                        <User className="w-4 h-4 text-gray-400" />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="login-password"
                                    className="block text-sm font-bold text-gray-800 mb-1.5"
                                >
                                    رمز عبور
                                </label>
                                <div className="relative">
                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        dir="ltr"
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            if (errorMessage) setErrorMessage(null);
                                        }}
                                        disabled={isSubmitting}
                                        placeholder="••••••••••"
                                        className="w-full py-3 pr-11 pl-11 text-left text-sm text-gray-900 caret-slate-900 bg-slate-50/70 hover:bg-white focus:bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 outline-none transition-all disabled:bg-gray-100"
                                    />
                                    <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none">
                                        <Lock className="w-4 h-4 text-gray-400" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        disabled={isSubmitting}
                                        aria-label={
                                            showPassword ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'
                                        }
                                        aria-pressed={showPassword}
                                        className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 hover:text-gray-700 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        {showPassword ? (
                                            <EyeOff className="w-4 h-4" />
                                        ) : (
                                            <Eye className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="login-captcha"
                                    className="flex items-center gap-1.5 text-sm font-bold text-gray-800 mb-2"
                                >
                                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                                    <span>کد امنیتی</span>
                                </label>

                                <div className="flex items-center gap-2.5 mb-2.5">
                                    <div className="flex-1 h-14 bg-slate-50 border border-gray-200 rounded-xl flex items-center justify-center overflow-hidden px-2">
                                        {isCaptchaLoading && !captcha ? (
                                            <div className="w-full h-10 bg-gray-200 rounded-lg animate-pulse" />
                                        ) : captcha?.captcha_image ? (
                                            <Image
                                                src={captcha.captcha_image}
                                                alt="تصویر کد امنیتی ۵ رقمی"
                                                width={180}
                                                height={56}
                                                unoptimized
                                                className={`h-12 w-auto select-none transition-opacity duration-300 ${isCaptchaLoading ? 'opacity-40' : 'opacity-100'
                                                    }`}
                                            />
                                        ) : (
                                            <span className="text-xs text-red-600 font-medium">
                                                خطا در بارگذاری تصویر
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleRefreshCaptcha}
                                        disabled={isCaptchaLoading || isSubmitting}
                                        title="دریافت کد امنیتی جدید"
                                        aria-label="دریافت کد امنیتی جدید"
                                        className="w-14 h-14 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-200 hover:border-blue-300 text-gray-600 hover:text-blue-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                        <RefreshCw
                                            style={{
                                                transform: `rotate(${refreshRotation}deg)`,
                                            }}
                                            className="w-5 h-5 transition-transform duration-500"
                                        />
                                    </button>
                                </div>

                                {captchaError && (
                                    <p className="text-xs text-red-600 font-medium mb-2">
                                        {captchaError}
                                    </p>
                                )}

                                <input
                                    ref={captchaInputRef}
                                    id="login-captcha"
                                    type="text"
                                    dir="ltr"
                                    inputMode="numeric"
                                    maxLength={5}
                                    autoComplete="off"
                                    value={captchaCode}
                                    onChange={handleCaptchaCodeChange}
                                    disabled={isSubmitting}
                                    placeholder="کد ۵ رقمی داخل تصویر"
                                    className="w-full py-3 px-4 text-center text-base font-bold tracking-[0.35em] text-gray-900 caret-slate-900 bg-slate-50/70 hover:bg-white focus:bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 outline-none transition-all placeholder:tracking-normal placeholder:font-normal placeholder:text-sm placeholder:text-gray-400 disabled:bg-gray-100"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting || isCaptchaLoading}
                                className="w-full mt-2 py-3.5 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {isSubmitting && (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                )}
                                <span>
                                    {isSubmitting ? 'در حال بررسی اطلاعات...' : 'ورود به پورتال'}
                                </span>
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </main>
    );
}