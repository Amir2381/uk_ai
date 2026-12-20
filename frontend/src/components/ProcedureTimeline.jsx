import {
    User,
    MapPin,
    Clock,
    Map as MapIcon,
    ListOrdered,
    Flag,
} from 'lucide-react';

export default function ProcedureTimeline({ steps = [], onReportStaff }) {
    if (!steps || steps.length === 0) {
        return (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center text-gray-500">
                مرحله‌ای برای این رویه ثبت نشده است.
            </div>
        );
    }

    const sortedSteps = [...steps].sort((a, b) => a.step_order - b.step_order);
    const isMultiStep = sortedSteps.length > 1;

    return (
        <section className="mt-8">
            <div className="mb-6 flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2 text-gray-800">
                    <ListOrdered className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-bold">
                        {isMultiStep ? 'مراحل انجام کار (نقشه راه)' : 'اطلاعات و محل مراجعه'}
                    </h3>
                </div>
                <span className="text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
                    {isMultiStep ? `${sortedSteps.length} مرحله متوالی` : 'انجام در ۱ مرحله'}
                </span>
            </div>

            <div className="space-y-6">
                {sortedSteps.map((step, index) => {
                    const isLastStep = index === sortedSteps.length - 1;
                    const staff = step.staff;

                    const locationParts = staff
                        ? [
                            staff.building,
                            staff.floor,
                            staff.room_number ? `اتاق ${staff.room_number}` : null,
                        ].filter(Boolean)
                        : [];

                    return (
                        <div key={step.id} className="relative flex gap-4">
                            {isMultiStep && (
                                <div className="flex flex-col items-center">
                                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-sm shrink-0 z-10">
                                        {step.step_order}
                                    </div>
                                    {!isLastStep && (
                                        <div className="w-0.5 flex-grow bg-blue-200 my-1 rounded-full" />
                                    )}
                                </div>
                            )}

                            <div className="flex-1 bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:border-blue-200 transition-colors">
                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                                        مرحله {step.step_order}
                                    </span>
                                    <h4 className="text-base sm:text-lg font-bold text-gray-900">
                                        {step.title}
                                    </h4>
                                </div>

                                {step.description && (
                                    <p className="text-sm text-gray-600 leading-relaxed mb-4">
                                        {step.description}
                                    </p>
                                )}

                                {staff ? (
                                    <div className="pt-4 border-t border-gray-100 space-y-3">
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                            <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5">
                                                    <User className="w-4 h-4 text-blue-600 shrink-0" />
                                                    <span>پیش چه کسی بروم؟</span>
                                                </div>
                                                <p className="text-sm font-bold text-gray-900">{staff.name}</p>
                                                {staff.role && (
                                                    <p className="text-xs text-gray-600 mt-0.5">{staff.role}</p>
                                                )}
                                            </div>

                                            <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 flex flex-col justify-between">
                                                <div>
                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5">
                                                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                                                        <span>کجا بروم؟</span>
                                                    </div>
                                                    <p className="text-sm font-medium text-gray-800 leading-relaxed">
                                                        {locationParts.length > 0
                                                            ? locationParts.join('، ')
                                                            : 'مکان ثبت نشده است'}
                                                    </p>
                                                </div>

                                                {staff.map_coordinates && (
                                                    <button
                                                        type="button"
                                                        disabled
                                                        title="نمایش موقعیت روی نقشه دانشگاه در فاز بعدی فعال می‌شود"
                                                        className="mt-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-gray-500 bg-white border border-dashed border-gray-300 px-2.5 py-1.5 rounded-md cursor-not-allowed w-fit"
                                                    >
                                                        <MapIcon className="w-3.5 h-3.5 shrink-0" />
                                                        <span>موقعیت روی نقشه (به‌زودی)</span>
                                                    </button>
                                                )}
                                            </div>

                                            <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 mb-1.5">
                                                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                                                    <span>چه زمانی بروم؟</span>
                                                </div>
                                                <p className="text-sm font-medium text-gray-800 leading-relaxed">
                                                    {staff.working_hours || 'ساعت کاری ثبت نشده است'}
                                                </p>
                                            </div>
                                        </div>

                                        {onReportStaff && (
                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => onReportStaff(staff.id)}
                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <Flag className="w-3.5 h-3.5" />
                                                    <span>گزارش مشکل این کارمند</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="pt-3 border-t border-gray-100 text-xs text-gray-500">
                                        این مرحله نیاز به مراجعه حضوری به کارمند مشخصی ندارد.
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}