'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
    ArrowRight,
    AlertTriangle,
    FileQuestion,
    RefreshCw,
} from 'lucide-react';
import { apiService } from '@/services/api';
import ProcedureCard from '@/components/ProcedureCard';
import ReportIssueModal from '@/components/ReportIssueModal';
import Toast from '@/components/Toast';

function ProcedureDetailContent({ procedureId }) {
    const [procedure, setProcedure] = useState(null);
    const [reports, setReports] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    const [isBookmarkUpdating, setIsBookmarkUpdating] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedStaffId, setSelectedStaffId] = useState(null);
    const [toast, setToast] = useState(null);

    useEffect(() => {
        if (!procedureId) return;

        let isCancelled = false;

        const loadProcedureData = async () => {
            const [procedureResult, reportsResult] = await Promise.allSettled([
                apiService.getProcedureById(procedureId),
                apiService.getProcedureReports(procedureId),
            ]);

            if (isCancelled) return;

            if (procedureResult.status === 'fulfilled') {
                setProcedure(procedureResult.value);
                setNotFound(false);
                setError(null);

                if (reportsResult.status === 'fulfilled') {
                    setReports(reportsResult.value);
                } else {
                    setReports([]);
                }
            } else {
                const status = procedureResult.reason?.response?.status;
                if (status === 404 || status === 422) {
                    setNotFound(true);
                    setError(null);
                } else {
                    setError(
                        'خطا در برقراری ارتباط با سرور. لطفاً از روشن بودن سرور مطمئن شوید و دوباره تلاش کنید.'
                    );
                }
            }

            setIsLoading(false);
        };

        loadProcedureData();

        return () => {
            isCancelled = true;
        };
    }, [procedureId, retryCount]);

    const handleRetry = () => {
        setIsLoading(true);
        setError(null);
        setNotFound(false);
        setRetryCount((prev) => prev + 1);
    };

    const handleNotify = useCallback(({ message, type }) => {
        setToast({ id: Date.now(), message, type });
    }, []);

    const handleCloseToast = useCallback(() => {
        setToast(null);
    }, []);

    const handleToggleBookmark = async () => {
        if (!procedure || isBookmarkUpdating) return;

        const wasBookmarked = Boolean(procedure.is_bookmarked);
        setIsBookmarkUpdating(true);

        try {
            if (wasBookmarked) {
                await apiService.removeBookmark(procedure.id);
                setProcedure((prev) =>
                    prev ? { ...prev, is_bookmarked: false } : prev
                );
                handleNotify({
                    message: 'این رویه از فهرست نشان‌شده‌ها حذف شد.',
                    type: 'success',
                });
            } else {
                await apiService.addBookmark(procedure.id);
                setProcedure((prev) =>
                    prev ? { ...prev, is_bookmarked: true } : prev
                );
                handleNotify({
                    message: 'این رویه به فهرست نشان‌شده‌های شما اضافه شد.',
                    type: 'success',
                });
            }
        } catch {
            handleNotify({
                message: 'خطا در به‌روزرسانی وضعیت نشان‌شده. لطفاً دوباره تلاش کنید.',
                type: 'error',
            });
        } finally {
            setIsBookmarkUpdating(false);
        }
    };

    const handleOpenReportModal = (staffId = null) => {
        setSelectedStaffId(staffId);
        setIsReportModalOpen(true);
    };

    const handleCloseReportModal = () => {
        setIsReportModalOpen(false);
        setSelectedStaffId(null);
    };

    const handleReportCreated = (newReport) => {
        setReports((prev) => [newReport, ...prev]);
    };

    return (
        <main className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors"
                    >
                        <ArrowRight className="w-4 h-4" />
                        <span>بازگشت به صفحه اصلی</span>
                    </Link>
                </div>

                {isLoading && (
                    <div className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-md overflow-hidden animate-pulse">
                        <div className="bg-blue-200 p-8 h-40" />
                        <div className="p-8 space-y-6">
                            <div className="h-6 bg-gray-200 rounded w-1/3" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="h-14 bg-gray-100 rounded-xl" />
                                <div className="h-14 bg-gray-100 rounded-xl" />
                            </div>
                            <div className="h-6 bg-gray-200 rounded w-1/4 mt-8" />
                            <div className="h-36 bg-gray-100 rounded-xl" />
                        </div>
                    </div>
                )}

                {!isLoading && notFound && (
                    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 sm:p-12 text-center max-w-xl mx-auto mt-10">
                        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
                            <FileQuestion className="w-8 h-8" />
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                            رویه مورد نظر یافت نشد
                        </h1>
                        <p className="text-sm text-gray-600 leading-relaxed mb-6">
                            ممکن است آدرس واردشده اشتباه باشد یا این رویه اداری در سامانه وجود نداشته باشد.
                        </p>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors"
                        >
                            <ArrowRight className="w-4 h-4" />
                            <span>بازگشت به صفحه اصلی و جستجو</span>
                        </Link>
                    </div>
                )}

                {!isLoading && error && (
                    <div className="bg-white border border-red-200 rounded-2xl shadow-sm p-8 sm:p-12 text-center max-w-xl mx-auto mt-10">
                        <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
                            <AlertTriangle className="w-8 h-8" />
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 mb-2">
                            مشکل در دریافت اطلاعات
                        </h1>
                        <p className="text-sm text-gray-600 leading-relaxed mb-6">
                            {error}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            <button
                                type="button"
                                onClick={handleRetry}
                                className="inline-flex items-center gap-2 bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                            >
                                <RefreshCw className="w-4 h-4" />
                                <span>تلاش مجدد</span>
                            </button>
                            <Link
                                href="/"
                                className="inline-flex items-center gap-2 bg-gray-100 text-gray-700 text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-200 transition-colors"
                            >
                                <span>بازگشت به خانه</span>
                            </Link>
                        </div>
                    </div>
                )}

                {!isLoading && !notFound && !error && procedure && (
                    <ProcedureCard
                        key={procedure.id}
                        procedure={procedure}
                        reports={reports}
                        onOpenReportModal={handleOpenReportModal}
                        onToggleBookmark={handleToggleBookmark}
                        isBookmarkUpdating={isBookmarkUpdating}
                    />
                )}
            </div>

            {isReportModalOpen && procedure && (
                <ReportIssueModal
                    procedure={procedure}
                    initialStaffId={selectedStaffId}
                    onClose={handleCloseReportModal}
                    onReportCreated={handleReportCreated}
                    onNotify={handleNotify}
                />
            )}

            {toast && (
                <Toast
                    key={toast.id}
                    message={toast.message}
                    type={toast.type}
                    onClose={handleCloseToast}
                />
            )}
        </main>
    );
}

export default function ProcedureDetailPage() {
    const params = useParams();
    const procedureId = Array.isArray(params?.id) ? params.id[0] : params?.id;

    return <ProcedureDetailContent key={procedureId} procedureId={procedureId} />;
}