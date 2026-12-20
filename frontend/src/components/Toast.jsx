'use client';

import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose }) {
    useEffect(() => {
        if (!message) return;

        const timer = setTimeout(() => {
            onClose();
        }, 3500);

        return () => {
            clearTimeout(timer);
        };
    }, [message, onClose]);

    if (!message) return null;

    const isSuccess = type === 'success';

    return (
        <div
            role={isSuccess ? 'status' : 'alert'}
            className="fixed bottom-5 left-5 right-5 sm:right-auto sm:max-w-md z-50"
        >
            <div
                className={`flex items-start gap-3 p-4 rounded-2xl shadow-lg border ${isSuccess
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
            >
                {isSuccess ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                )}

                <p className="text-sm font-semibold leading-relaxed flex-1">
                    {message}
                </p>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="بستن اعلان"
                    className={`p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${isSuccess
                            ? 'text-emerald-700 hover:bg-emerald-100'
                            : 'text-red-700 hover:bg-red-100'
                        }`}
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}