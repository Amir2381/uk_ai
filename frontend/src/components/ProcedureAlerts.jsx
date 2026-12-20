import {
    AlertTriangle,
    CheckCircle2,
    MessageSquareWarning,
    User,
    Calendar,
} from 'lucide-react';

const REPORT_TYPE_LABELS = {
    staff_absent: 'غیبت / مرخصی کارمند',
    location_changed: 'تغییر مکان یا اتاق',
    hours_changed: 'تغییر ساعت کاری',
    docs_changed: 'تغییر مدارک لازم',
    other: 'سایر موارد',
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

export default function ProcedureAlerts({ reports = [] }) {
    if (!reports || reports.length === 0) {
        return null;
    }

    return (
        <section className="mt-8 bg-amber-50/70 border border-amber-200 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-amber-200/80">
                <div className="flex items-center gap-2 text-amber-900">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <h3 className="text-base sm:text-lg font-bold">
                        اطلاعیه‌ها و گزارش‌های اخیر دانشجویان
                    </h3>
                </div>
                <span className="text-xs font-bold bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
                    {reports.length} گزارش فعال
                </span>
            </div>

            <div className="space-y-3">
                {reports.map((report) => {
                    const isVerified = report.status === 'verified';
                    const typeLabel =
                        REPORT_TYPE_LABELS[report.report_type] || 'گزارش تغییر';
                    const formattedDate = formatPersianDate(report.created_at);

                    return (
                        <div
                            key={report.id}
                            className="bg-white border border-amber-200/80 rounded-xl p-4 shadow-xs"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-lg">
                                        <MessageSquareWarning className="w-3.5 h-3.5 text-amber-700" />
                                        {typeLabel}
                                    </span>

                                    {isVerified ? (
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            تأییدشده
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full">
                                            گزارش دانشجویی
                                        </span>
                                    )}
                                </div>

                                {formattedDate && (
                                    <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                                        <Calendar className="w-3.5 h-3.5" />
                                        {formattedDate}
                                    </span>
                                )}
                            </div>

                            {report.staff_name && (
                                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-md mb-2">
                                    <User className="w-3.5 h-3.5 text-gray-500" />
                                    <span>مربوط به: {report.staff_name}</span>
                                </div>
                            )}

                            {report.description && (
                                <p className="text-sm text-gray-700 leading-relaxed">
                                    {report.description}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}