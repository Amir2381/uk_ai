'use client';

import { useState } from 'react';
import {
    Building2,
    FileText,
    Info,
    CheckSquare,
    Square,
    CheckCircle2,
    Flag,
    Bookmark,
    Loader2,
} from 'lucide-react';
import ProcedureAlerts from './ProcedureAlerts';
import ProcedureTimeline from './ProcedureTimeline';

export default function ProcedureCard({
    procedure,
    reports = [],
    onOpenReportModal,
    onToggleBookmark,
    isBookmarkUpdating = false,
}) {
    const [checkedDocs, setCheckedDocs] = useState({});

    if (!procedure) return null;

    const documents = procedure.prerequisites?.documents || [];
    const checkedCount = documents.filter((_, index) => checkedDocs[index]).length;
    const allDocsReady = documents.length > 0 && checkedCount === documents.length;
    const isBookmarked = Boolean(procedure.is_bookmarked);

    const toggleDocument = (index) => {
        setCheckedDocs((prev) => ({
            ...prev,
            [index]: !prev[index],
        }));
    };

    return (
        <article className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-md overflow-hidden">
            <div className="bg-gradient-to-l from-blue-600 to-blue-700 p-6 sm:p-8 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3 py-1 rounded-full text-xs sm:text-sm font-medium">
                            <Info className="w-4 h-4" />
                            {procedure.category}
                        </span>

                        {procedure.department?.name && (
                            <span className="inline-flex items-center gap-1.5 bg-blue-900/35 px-3 py-1 rounded-full text-xs sm:text-sm font-medium">
                                <Building2 className="w-4 h-4" />
                                واحد مسئول: {procedure.department.name}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {onToggleBookmark && (
                            <button
                                type="button"
                                onClick={onToggleBookmark}
                                disabled={isBookmarkUpdating}
                                aria-pressed={isBookmarked}
                                className={`inline-flex items-center gap-1.5 border text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${isBookmarked
                                        ? 'bg-amber-400 hover:bg-amber-300 border-amber-300 text-amber-950 shadow-xs'
                                        : 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
                                    }`}
                            >
                                {isBookmarkUpdating ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Bookmark
                                        className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                                    />
                                )}
                                <span>{isBookmarked ? 'نشان‌شده' : 'نشان کردن'}</span>
                            </button>
                        )}

                        {onOpenReportModal && (
                            <button
                                type="button"
                                onClick={() => onOpenReportModal(null)}
                                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                            >
                                <Flag className="w-4 h-4" />
                                <span>گزارش تغییر یا مشکل در اطلاعات</span>
                            </button>
                        )}
                    </div>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">
                    {procedure.title}
                </h1>

                {procedure.department?.description && (
                    <p className="mt-2 text-sm text-blue-100 leading-relaxed">
                        {procedure.department.description}
                    </p>
                )}
            </div>

            <div className="p-6 sm:p-8">
                <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                        <div className="flex items-center gap-2 text-gray-800">
                            <FileText className="w-5 h-5 text-blue-600" />
                            <h2 className="text-lg font-bold">
                                چه چیزی با خود ببرم؟ (مدارک و پیش‌نیازها)
                            </h2>
                        </div>

                        {documents.length > 0 && (
                            <span
                                className={`text-xs font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1 ${allDocsReady
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-gray-100 text-gray-600'
                                    }`}
                            >
                                {allDocsReady && <CheckCircle2 className="w-3.5 h-3.5" />}
                                {checkedCount} از {documents.length} مدرک آماده شده
                            </span>
                        )}
                    </div>

                    {documents.length > 0 ? (
                        <>
                            <p className="text-xs text-gray-500 mb-3">
                                برای اطمینان از کامل بودن مدارک قبل از مراجعه، می‌توانید روی هر مورد کلیک کرده و آن را تیک بزنید:
                            </p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {documents.map((doc, index) => {
                                    const isChecked = Boolean(checkedDocs[index]);
                                    return (
                                        <li key={index}>
                                            <button
                                                type="button"
                                                onClick={() => toggleDocument(index)}
                                                className={`w-full text-right flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${isChecked
                                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                                        : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-blue-50/50 hover:border-blue-200'
                                                    }`}
                                            >
                                                {isChecked ? (
                                                    <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                                                ) : (
                                                    <Square className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                                                )}
                                                <span
                                                    className={`text-sm font-medium leading-relaxed ${isChecked ? 'line-through opacity-75' : ''
                                                        }`}
                                                >
                                                    {doc}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </>
                    ) : (
                        <p className="text-gray-500 text-sm bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
                            هیچ مدرک خاصی برای این رویه ثبت نشده است.
                        </p>
                    )}
                </section>

                <ProcedureAlerts reports={reports} />

                <ProcedureTimeline
                    steps={procedure.steps || []}
                    onReportStaff={
                        onOpenReportModal
                            ? (staffId) => onOpenReportModal(staffId)
                            : undefined
                    }
                />
            </div>
        </article>
    );
}