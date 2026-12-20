'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
    FolderOpen,
    Layers,
    ChevronLeft,
    X,
    AlertCircle,
    RefreshCw,
} from 'lucide-react';
import { apiService } from '@/services/api';

export default function CategoryBrowser() {
    const [categories, setCategories] = useState([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const [categoriesError, setCategoriesError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    const [selectedCategory, setSelectedCategory] = useState(null);
    const [categoryProcedures, setCategoryProcedures] = useState([]);
    const [isLoadingProcedures, setIsLoadingProcedures] = useState(false);
    const [proceduresError, setProceduresError] = useState(null);

    const requestIdRef = useRef(0);

    useEffect(() => {
        let isCancelled = false;

        const fetchCategories = async () => {
            try {
                const data = await apiService.getCategories();
                if (!isCancelled) {
                    setCategories(data);
                    setCategoriesError(null);
                }
            } catch {
                if (!isCancelled) {
                    setCategoriesError('خطا در دریافت دسته‌بندی‌ها. لطفاً دوباره تلاش کنید.');
                    setCategories([]);
                }
            } finally {
                if (!isCancelled) {
                    setIsLoadingCategories(false);
                }
            }
        };

        fetchCategories();

        return () => {
            isCancelled = true;
        };
    }, [retryCount]);

    const handleRetryCategories = () => {
        setIsLoadingCategories(true);
        setCategoriesError(null);
        setRetryCount((prev) => prev + 1);
    };

    const handleClearSelection = () => {
        requestIdRef.current += 1;
        setSelectedCategory(null);
        setCategoryProcedures([]);
        setProceduresError(null);
        setIsLoadingProcedures(false);
    };

    const loadCategoryProcedures = async (categoryName) => {
        const currentRequestId = requestIdRef.current + 1;
        requestIdRef.current = currentRequestId;

        setSelectedCategory(categoryName);
        setIsLoadingProcedures(true);
        setProceduresError(null);

        try {
            const data = await apiService.getProceduresByCategory(categoryName);
            if (requestIdRef.current === currentRequestId) {
                setCategoryProcedures(data);
            }
        } catch {
            if (requestIdRef.current === currentRequestId) {
                setProceduresError('خطا در دریافت رویه‌های این دسته‌بندی. لطفاً دوباره تلاش کنید.');
                setCategoryProcedures([]);
            }
        } finally {
            if (requestIdRef.current === currentRequestId) {
                setIsLoadingProcedures(false);
            }
        }
    };

    const handleCategoryClick = (categoryName) => {
        if (selectedCategory === categoryName) {
            handleClearSelection();
            return;
        }
        loadCategoryProcedures(categoryName);
    };

    return (
        <section className="mt-12">
            <div className="flex items-center gap-2.5 mb-6">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                        مرور بر اساس دسته‌بندی
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500">
                        یک موضوع را انتخاب کنید تا رویه‌های مرتبط با آن نمایش داده شود
                    </p>
                </div>
            </div>

            {isLoadingCategories && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[1, 2, 3, 4, 5].map((item) => (
                        <div
                            key={item}
                            className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm animate-pulse"
                        >
                            <div className="w-9 h-9 bg-gray-200 rounded-xl mb-3" />
                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                            <div className="h-3 bg-gray-100 rounded w-1/2" />
                        </div>
                    ))}
                </div>
            )}

            {!isLoadingCategories && categoriesError && (
                <div className="bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm">
                    <div className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium text-gray-700 mb-4">
                        {categoriesError}
                    </p>
                    <button
                        type="button"
                        onClick={handleRetryCategories}
                        className="inline-flex items-center gap-2 bg-blue-600 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                    >
                        <RefreshCw className="w-4 h-4" />
                        <span>تلاش مجدد</span>
                    </button>
                </div>
            )}

            {!isLoadingCategories && !categoriesError && categories.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
                    هیچ دسته‌بندی‌ای در سامانه ثبت نشده است.
                </div>
            )}

            {!isLoadingCategories && !categoriesError && categories.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {categories.map((category) => {
                        const isSelected = selectedCategory === category.name;
                        return (
                            <button
                                key={category.name}
                                type="button"
                                onClick={() => handleCategoryClick(category.name)}
                                className={`text-right rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${isSelected
                                        ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                                        : 'bg-white text-gray-900 border-gray-200 shadow-sm hover:border-blue-300 hover:bg-blue-50/40'
                                    }`}
                            >
                                <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${isSelected
                                            ? 'bg-white/20 text-white'
                                            : 'bg-blue-50 text-blue-600'
                                        }`}
                                >
                                    <FolderOpen className="w-5 h-5" />
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold leading-snug">
                                        {category.name}
                                    </h3>
                                    <p
                                        className={`text-xs mt-1 font-medium ${isSelected ? 'text-blue-100' : 'text-gray-500'
                                            }`}
                                    >
                                        {category.procedure_count} رویه اداری
                                    </p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {selectedCategory && (
                <div className="mt-6 bg-white border border-blue-200 rounded-2xl p-5 sm:p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                            <FolderOpen className="w-5 h-5 text-blue-600" />
                            <h3 className="text-base sm:text-lg font-bold text-gray-900">
                                رویه‌های دسته «{selectedCategory}»
                            </h3>
                        </div>

                        <button
                            type="button"
                            onClick={handleClearSelection}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                            <span>بستن لیست</span>
                        </button>
                    </div>

                    {isLoadingProcedures && (
                        <div className="space-y-3 animate-pulse">
                            <div className="h-14 bg-gray-100 rounded-xl" />
                            <div className="h-14 bg-gray-100 rounded-xl" />
                        </div>
                    )}

                    {!isLoadingProcedures && proceduresError && (
                        <div className="text-center py-4">
                            <p className="text-sm text-red-600 mb-3">{proceduresError}</p>
                            <button
                                type="button"
                                onClick={() => loadCategoryProcedures(selectedCategory)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors cursor-pointer"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>تلاش مجدد</span>
                            </button>
                        </div>
                    )}

                    {!isLoadingProcedures && !proceduresError && categoryProcedures.length > 0 && (
                        <ul className="divide-y divide-gray-100">
                            {categoryProcedures.map((proc) => (
                                <li key={proc.id}>
                                    <Link
                                        href={`/procedures/${proc.id}`}
                                        className="py-3.5 px-3 -mx-3 rounded-xl hover:bg-blue-50 transition-colors flex items-center justify-between gap-3 group"
                                    >
                                        <div>
                                            <h4 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                                                {proc.title}
                                            </h4>
                                            <p className="text-xs text-gray-500 mt-1">
                                                مشاهده مدارک لازم، مسئولین و مراحل انجام کار
                                            </p>
                                        </div>
                                        <ChevronLeft className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:-translate-x-1 transition-all shrink-0" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </section>
    );
}