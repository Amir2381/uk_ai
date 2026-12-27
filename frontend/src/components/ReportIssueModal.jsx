'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Flag, Loader2, AlertCircle, Info } from 'lucide-react';
import { apiService } from '@/services/api';
import CustomSelect from './CustomSelect';

const REPORT_TYPE_OPTIONS = [
    { value: 'staff_absent', label: 'غیبت / مرخصی کارمند' },
    { value: 'location_changed', label: 'تغییر مکان یا اتاق' },
    { value: 'hours_changed', label: 'تغییر ساعت کاری' },
    { value: 'docs_changed', label: 'تغییر مدارک لازم' },
    { value: 'other', label: 'سایر موارد' },
];

export default function ReportIssueModal({
    procedure,
    initialStaffId = null,
    onClose,
    onReportCreated,
    onNotify,
}) {
    const uniqueStaffList = useMemo(() => {
        const seenIds = new Set();
        const staffMembers = [];

        for (const step of procedure?.steps || []) {
            if (step.staff && !seenIds.has(step.staff.id)) {
                seenIds.add(step.staff.id);
                staffMembers.push(step.staff);
            }
        }

        return staffMembers;
    }, [procedure]);

    const targetOptions = useMemo(() => {
        const items = [
            {
                value: 'procedure',
                label: 'کل این رویه',
                sublabel: procedure?.title || '',
            },
        ];

        for (const staff of uniqueStaffList) {
            items.push({
                value: `staff:${staff.id}`,
                label: `کارمند: ${staff.name}`,
                sublabel: staff.role || '',
            });
        }

        return items;
    }, [procedure, uniqueStaffList]);

    const [target, setTarget] = useState(
        initialStaffId ? `staff:${initialStaffId}` : 'procedure'
    );
    const [reportType, setReportType] = useState(
        initialStaffId ? 'staff_absent' : 'docs_changed'
    );
    const [description, setDescription] = useState('');
    const [validationError, setValidationError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !isSubmitting) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isSubmitting, onClose]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedDescription = description.trim();
        if (reportType === 'other' && !trimmedDescription) {
            setValidationError(
                'در صورت انتخاب گزینه «سایر موارد»، وارد کردن توضیحات الزامی است.'
            );
            return;
        }

        setValidationError(null);
        setIsSubmitting(true);

        const isStaffTarget = target.startsWith('staff:');
        const payload = {
            procedure_id: isStaffTarget ? null : procedure.id,
            staff_id: isStaffTarget ? Number(target.replace('staff:', '')) : null,
            report_type: reportType,
            description: trimmedDescription || null,
        };

        try {
            const createdReport = await apiService.createReport(payload);
            onReportCreated(createdReport);
            onNotify({
                message: 'گزارش شما با موفقیت ثبت شد و به لیست هشدارها اضافه گردید.',
                type: 'success',
            });
            onClose();
        } catch {
            onNotify({
                message: 'خطا در ثبت گزارش. لطفاً اتصال به سرور را بررسی کرده و دوباره تلاش کنید.',
                type: 'error',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-40 overflow-y-auto bg-black/50 backdrop-blur-xs"
            onClick={() => {
                if (!isSubmitting) onClose();
            }}
        >
            <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="report-modal-title"
                    className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-gray-200 my-auto"
                    onClick={(event) => event.stopPropagation()}
                >
                    <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-gray-50 border-b border-gray-200 rounded-t-2xl">
                        <div className="flex items-center gap-2 text-gray-900">
                            <Flag className="w-5 h-5 text-amber-600" />
                            <h2 id="report-modal-title" className="text-base sm:text-lg font-bold">
                                گزارش تغییر یا مشکل در اطلاعات
                            </h2>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            aria-label="بستن پنجره"
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 hover:text-gray-800 transition-colors cursor-pointer disabled:opacity-50"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-5 space-y-4">
                        <div>
                            <label
                                id="report-target-label"
                                htmlFor="report-target"
                                className="block text-sm font-bold text-gray-800 mb-1.5"
                            >
                                این گزارش مربوط به چیست؟
                            </label>
                            <CustomSelect
                                id="report-target"
                                labelId="report-target-label"
                                options={targetOptions}
                                value={target}
                                onChange={setTarget}
                                disabled={isSubmitting}
                            />
                        </div>

                        <div>
                            <label
                                id="report-type-label"
                                htmlFor="report-type"
                                className="block text-sm font-bold text-gray-800 mb-1.5"
                            >
                                نوع تغییر یا مشکل
                            </label>
                            <CustomSelect
                                id="report-type"
                                labelId="report-type-label"
                                options={REPORT_TYPE_OPTIONS}
                                value={reportType}
                                onChange={(nextValue) => {
                                    setReportType(nextValue);
                                    if (validationError) setValidationError(null);
                                }}
                                disabled={isSubmitting}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="report-description"
                                className="block text-sm font-bold text-gray-800 mb-1.5"
                            >
                                توضیحات تکمیلی
                                {reportType === 'other' ? (
                                    <span className="text-red-600 mr-1">(الزامی)</span>
                                ) : (
                                    <span className="text-xs font-normal text-gray-500 mr-1">
                                        (اختیاری)
                                    </span>
                                )}
                            </label>
                            <textarea
                                id="report-description"
                                rows={3}
                                value={description}
                                onChange={(event) => {
                                    setDescription(event.target.value);
                                    if (validationError) setValidationError(null);
                                }}
                                disabled={isSubmitting}
                                placeholder="مثلاً: امروز کارمند در اتاق ۱۰۵ مستقر است یا مدرک جدیدی درخواست می‌شود..."
                                className={`w-full p-3 text-sm text-gray-900 caret-slate-900 bg-slate-50/70 hover:bg-white focus:bg-white border rounded-xl focus:ring-2 outline-none resize-none transition-colors ${validationError
                                        ? 'border-red-400 focus:ring-red-200 focus:border-red-500'
                                        : 'border-gray-300 focus:ring-blue-500/25 focus:border-blue-600'
                                    }`}
                            />

                            {validationError && (
                                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{validationError}</span>
                                </p>
                            )}
                        </div>

                        <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 flex items-start gap-2 text-right">
                            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-blue-900 leading-relaxed">
                                این گزارش با مشخصات حساب شما (نام و شماره دانشجویی/کد پرسنلی) برای بررسی مدیر سامانه ثبت می‌شود، اما در صفحه رویه به‌صورت ناشناس برای سایر کاربران نمایش داده خواهد شد.
                            </p>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="px-4 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                            >
                                انصراف
                            </button>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
                            >
                                {isSubmitting && (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                )}
                                <span>{isSubmitting ? 'در حال ارسال...' : 'ثبت گزارش'}</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}