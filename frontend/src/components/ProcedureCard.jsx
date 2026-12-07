import { CheckCircle2, FileText, Info } from 'lucide-react';

export default function ProcedureCard({ procedure }) {
    if (!procedure) return null;

    const documents = procedure.prerequisites?.documents || [];

    return (
        <div className="w-full max-w-2xl mx-auto mt-8 bg-white border border-gray-200 rounded-xl shadow-md overflow-hidden text-right">

            <div className="bg-blue-600 p-6 text-white">
                <div className="flex items-center gap-2 mb-2 opacity-90">
                    <Info className="w-5 h-5" />
                    <span className="text-sm font-medium">{procedure.category}</span>
                </div>
                <h2 className="text-2xl font-bold">{procedure.title}</h2>
            </div>

            <div className="p-6">
                <div className="mb-4 flex items-center gap-2 text-gray-700">
                    <FileText className="w-5 h-5 text-blue-500" />
                    <h3 className="text-lg font-semibold border-b pb-2 border-gray-100 flex-grow">
                        مدارک و پیش‌نیازهای لازم:
                    </h3>
                </div>

                {documents.length > 0 ? (
                    <ul className="space-y-3">
                        {documents.map((doc, index) => (
                            <li key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                                <span className="text-gray-800 font-medium">{doc}</span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-gray-500 italic bg-gray-50 p-4 rounded-lg text-center">
                        هیچ مدرک خاصی برای این رویه ثبت نشده است.
                    </p>
                )}

                <div className="mt-8 bg-amber-50 border border-amber-200 p-4 rounded-lg">
                    <p className="text-amber-800 text-sm font-medium text-center">
                        فاز بعدی: در این قسمت نام کارمند مسئول و ساعت مراجعه نمایش داده خواهد شد.
                    </p>
                </div>
            </div>

        </div>
    );
}
