'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Flame, Pin, ChevronLeft, AlertCircle, RefreshCw } from 'lucide-react';
import { apiService } from '@/services/api';

const SEASON_TABS = [
    { value: null, label: 'پیشنهاد فصل جاری' },
    { value: 'start_of_semester', label: 'ابتدای ترم' },
    { value: 'end_of_semester', label: 'پایان ترم' },
    { value: 'all_year', label: 'همه فصل‌ها' },
];

export default function TrendingProcedures() {
    const [selectedSeason, setSelectedSeason] = useState(null);
    const [procedures, setProcedures] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let isCancelled = false;

        const fetchTrending = async () => {
            try {
                const data = await apiService.getTrendingProcedures(selectedSeason);
                if (!isCancelled) {
                    setProcedures(data);
                    setError(null);
                }
            } catch {
                if (!isCancelled) {
                    setError('خطا در دریافت رویه‌های پرکاربرد. لطفاً دوباره تلاش کنید.');
                    setProcedures([]);
                }
            } finally {
                if (!isCancelled) {
                    setIsLoading(false);
                }
            }
        };

        fetchTrending();

        return () => {
            isCancelled = true;
        };
    }, [selectedSeason, retryCount]);

    const handleSeasonChange = (seasonValue) => {
        if (seasonValue === selectedSeason) return;
        setIsLoading(true);
        setError(null);
        setSelectedSeason(seasonValue);
    };

    const handleRetry = () => {
        setIsLoading(true);
        setError(null);
        setRetryCount((prev) => prev + 1);
    };

    return (
        <section className="mt-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                        <Flame className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                            رویه‌های پرکاربرد و فصلی
                        </h2>
                        <p className="text-xs sm:text-sm text-gray-500">
                            مهم‌ترین کارهای اداری متناسب با زمان فعلی ترم
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {SEASON_TABS.map((tab) => {
                        const isActive = selectedSeason === tab.value;
                        return (
                            <button
                                key={tab.label}
                                type="button"
                                onClick={() => handleSeasonChange(tab.value)}
                                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${isActive
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {isLoading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((item) => (
                        <div
                            key={item}
                            className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm animate-pulse"
                        >
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div className="h-6 bg-gray-200 rounded-full w-24" />
                                <div className="h-6 bg-amber-100 rounded-full w-20" />
                            </div>
                            <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                            <div className="h-4 bg-gray-100 rounded w-1/2 mt-4" />
                        </div>
                    ))}
                </div>
            )}

            {!isLoading && error && (
                <div className="bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm">
                    <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-gray-700 mb-4">{error}</p>
                    <button
                        type="button"
                        onClick={handleRetry}
                        className="inline-flex items-center gap-2 bg-blue-600 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                        <RefreshCw className="w-4 h-4" />
                        <span>تلاش مجدد</span>
                    </button>
                </div>
            )}

            {!isLoading && !error && procedures.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
                    رویه‌ای برای این بازه زمانی ثبت نشده است.
                </div>
            )}

            {!isLoading && !error && procedures.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {procedures.map((proc) => (
                        <Link
                            key={proc.id}
                            href={`/procedures/${proc.id}`}
                            className="group bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between gap-4"
                        >
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                    <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                                        {proc.category}
                                    </span>

                                    {proc.is_pinned && (
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full">
                                            <Pin className="w-3.5 h-3.5" />
                                            <span>پرتکرار / مهم</span>
                                        </span>
                                    )}
                                </div>

                                <h3 className="text-base font-bold text-gray-900 group-hover:text-blue-700 transition-colors leading-snug">
                                    {proc.title}
                                </h3>
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs font-semibold text-blue-600">
                                <span>مشاهده مدارک و مراحل</span>
                                <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </section>
    );
}