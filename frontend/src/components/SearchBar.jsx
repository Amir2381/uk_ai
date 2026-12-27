'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Search, Loader2, ChevronLeft } from 'lucide-react';
import { apiService } from '@/services/api';

export default function SearchBar() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    const containerRef = useRef(null);
    const inputRef = useRef(null);
    const debounceTimerRef = useRef(null);
    const requestIdRef = useRef(0);

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (!isDropdownOpen) return;

        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };

        const handleDocumentKeyDown = (event) => {
            if (event.key === 'Escape') {
                setIsDropdownOpen(false);
                inputRef.current?.blur();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleDocumentKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleDocumentKeyDown);
        };
    }, [isDropdownOpen]);

    const fetchResults = async (searchQuery) => {
        const currentRequestId = requestIdRef.current + 1;
        requestIdRef.current = currentRequestId;

        setIsLoading(true);
        setError(null);
        try {
            const data = await apiService.searchProcedures(searchQuery);
            if (requestIdRef.current === currentRequestId) {
                setResults(data);
                setHasSearched(true);
                setIsDropdownOpen(true);
            }
        } catch {
            if (requestIdRef.current === currentRequestId) {
                setError('خطا در دریافت اطلاعات از سرور. لطفاً دوباره تلاش کنید.');
                setResults([]);
                setHasSearched(false);
                setIsDropdownOpen(false);
            }
        } finally {
            if (requestIdRef.current === currentRequestId) {
                setIsLoading(false);
            }
        }
    };

    const handleInputChange = (e) => {
        const value = e.target.value;
        setQuery(value);

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        if (value.trim() === '') {
            requestIdRef.current += 1;
            setResults([]);
            setError(null);
            setIsLoading(false);
            setHasSearched(false);
            setIsDropdownOpen(false);
            return;
        }

        setHasSearched(false);
        debounceTimerRef.current = setTimeout(() => {
            fetchResults(value.trim());
        }, 500);
    };

    const handleInputFocus = () => {
        if (query.trim() !== '' && (results.length > 0 || hasSearched)) {
            setIsDropdownOpen(true);
        }
    };

    const handleInputKeyDown = (e) => {
        if (e.key === 'Escape') {
            setIsDropdownOpen(false);
            inputRef.current?.blur();
        }
    };

    return (
        <div ref={containerRef} className="w-full max-w-2xl mx-auto relative z-30">
            <div className="relative">
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    onKeyDown={handleInputKeyDown}
                    placeholder="جستجوی رویه‌ها (مثلاً: خوابگاه یا تسویه)..."
                    className="w-full p-4 pr-12 text-gray-900 caret-slate-900 border border-gray-300 rounded-xl bg-slate-50/70 hover:bg-white focus:bg-white focus:ring-2 focus:ring-blue-500/25 focus:border-blue-600 outline-none shadow-sm transition-all"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                    {isLoading ? (
                        <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                    ) : (
                        <Search className="w-5 h-5 text-gray-400" />
                    )}
                </div>
            </div>

            {error && (
                <div className="mt-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl text-right">
                    {error}
                </div>
            )}

            {isDropdownOpen && results.length > 0 && (
                <ul className="absolute z-30 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-72 overflow-auto divide-y divide-gray-100 text-right">
                    {results.map((procedure) => (
                        <li key={procedure.id}>
                            <Link
                                href={`/procedures/${procedure.id}`}
                                onClick={() => setIsDropdownOpen(false)}
                                className="p-4 hover:bg-blue-50 transition-colors flex justify-between items-center gap-3"
                            >
                                <div>
                                    <h4 className="text-sm font-bold text-gray-800">
                                        {procedure.title}
                                    </h4>
                                    <span className="text-xs text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded-full mt-1.5 inline-block">
                                        {procedure.category}
                                    </span>
                                </div>
                                <ChevronLeft className="w-4 h-4 text-gray-400 shrink-0" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {isDropdownOpen &&
                query.trim() !== '' &&
                !isLoading &&
                hasSearched &&
                results.length === 0 &&
                !error && (
                    <div className="absolute z-30 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg p-4 text-center text-sm text-gray-500">
                        متأسفانه رویه‌ای با این عبارت پیدا نشد.
                    </div>
                )}
        </div>
    );
}