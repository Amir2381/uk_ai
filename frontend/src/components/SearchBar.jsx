'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';

export default function SearchBar({ onResultSelect }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);


    const debounceTimerRef = useRef(null);


    const handleInputChange = (e) => {
        const value = e.target.value;
        setQuery(value);

        if (value.trim() === '') {
            setResults([]);
            setError(null);
            return;
        }

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
            fetchResults(value);
        }, 500);
    };


    const fetchResults = async (searchQuery) => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await apiService.searchProcedures(searchQuery);
            setResults(data);
        } catch (err) {
            setError('خطا در دریافت اطلاعات از سرور. لطفا دوباره تلاش کنید.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-2xl mx-auto relative">
            <div className="relative">
                <input
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    placeholder="جستجوی رویه‌ها (مثلاً: خوابگاه)..."
                    className="w-full p-4 pr-12 text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    {isLoading ? (
                        <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                    ) : (
                        <Search className="w-5 h-5 text-gray-400" />
                    )}
                </div>
            </div>

            {error && (
                <div className="mt-2 p-2 text-sm text-red-600 bg-red-100 rounded-md text-right">
                    {error}
                </div>
            )}

            {results.length > 0 && (
                <ul className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto divide-y divide-gray-100 text-right">
                    {results.map((procedure) => (
                        <li
                            key={procedure.id}
                            onClick={() => onResultSelect(procedure)}
                            className="p-4 hover:bg-blue-50 cursor-pointer transition-colors flex justify-between items-center"
                        >
                            <div>
                                <h4 className="text-sm font-semibold text-gray-800">{procedure.title}</h4>
                                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full mt-1 inline-block">
                                    {procedure.category}
                                </span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {query.trim() !== '' && !isLoading && results.length === 0 && !error && (
                <div className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-lg shadow-lg p-4 text-center text-gray-500">
                    متاسفانه رویه‌ای پیدا نشد.
                </div>
            )}
        </div>
    );
}
