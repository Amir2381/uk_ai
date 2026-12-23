'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function CustomSelect({
    id,
    labelId,
    options = [],
    value,
    onChange,
    placeholder = 'انتخاب کنید...',
    disabled = false,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(0);

    const containerRef = useRef(null);
    const buttonRef = useRef(null);
    const optionRefs = useRef([]);

    const menuOpen = isOpen && !disabled;
    const selectedIndex = options.findIndex((option) => option.value === value);
    const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
    const listboxId = id ? `${id}-listbox` : undefined;

    useEffect(() => {
        if (!menuOpen) return;

        const handleClickOutside = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleDocumentKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setIsOpen(false);
                buttonRef.current?.focus();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleDocumentKeyDown, true);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleDocumentKeyDown, true);
        };
    }, [menuOpen]);

    const scrollOptionIntoView = (index) => {
        const optionElement = optionRefs.current[index];
        if (optionElement && typeof optionElement.scrollIntoView === 'function') {
            optionElement.scrollIntoView({ block: 'nearest' });
        }
    };

    const handleToggle = () => {
        if (disabled) return;
        if (!isOpen) {
            const startIndex = selectedIndex >= 0 ? selectedIndex : 0;
            setHighlightedIndex(startIndex);
            setIsOpen(true);
        } else {
            setIsOpen(false);
        }
    };

    const handleSelect = (optionValue) => {
        if (disabled) return;
        onChange(optionValue);
        setIsOpen(false);
        buttonRef.current?.focus();
    };

    const handleKeyDown = (event) => {
        if (disabled || options.length === 0) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!menuOpen) {
                const startIndex = selectedIndex >= 0 ? selectedIndex : 0;
                setHighlightedIndex(startIndex);
                setIsOpen(true);
            } else {
                const nextIndex = (highlightedIndex + 1) % options.length;
                setHighlightedIndex(nextIndex);
                scrollOptionIntoView(nextIndex);
            }
            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (!menuOpen) {
                const startIndex =
                    selectedIndex >= 0 ? selectedIndex : options.length - 1;
                setHighlightedIndex(startIndex);
                setIsOpen(true);
            } else {
                const prevIndex =
                    (highlightedIndex - 1 + options.length) % options.length;
                setHighlightedIndex(prevIndex);
                scrollOptionIntoView(prevIndex);
            }
            return;
        }

        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (!menuOpen) {
                const startIndex = selectedIndex >= 0 ? selectedIndex : 0;
                setHighlightedIndex(startIndex);
                setIsOpen(true);
            } else if (options[highlightedIndex]) {
                handleSelect(options[highlightedIndex].value);
            }
            return;
        }

        if (event.key === 'Tab' && menuOpen) {
            setIsOpen(false);
        }
    };

    const activeOptionId =
        menuOpen && id && options[highlightedIndex]
            ? `${id}-option-${highlightedIndex}`
            : undefined;

    return (
        <div
            ref={containerRef}
            className={`relative ${menuOpen ? 'z-30' : 'z-10'}`}
        >
            <button
                ref={buttonRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                aria-controls={listboxId}
                aria-labelledby={labelId}
                onClick={handleToggle}
                onKeyDown={handleKeyDown}
                className={`w-full flex items-center justify-between gap-3 p-3 text-right text-sm bg-white border rounded-xl outline-none transition-all ${disabled
                        ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                        : menuOpen
                            ? 'border-blue-500 ring-2 ring-blue-500/20 text-gray-900 cursor-pointer'
                            : 'border-gray-300 text-gray-900 hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 cursor-pointer'
                    }`}
            >
                <span className="flex flex-col min-w-0 flex-1">
                    {selectedOption ? (
                        <>
                            <span className="font-semibold text-gray-900 truncate">
                                {selectedOption.label}
                            </span>
                            {selectedOption.sublabel && (
                                <span className="text-xs text-gray-500 truncate mt-0.5">
                                    {selectedOption.sublabel}
                                </span>
                            )}
                        </>
                    ) : (
                        <span className="text-gray-400">{placeholder}</span>
                    )}
                </span>

                <ChevronDown
                    className={`w-4 h-4 text-gray-500 shrink-0 transition-transform duration-200 ${menuOpen ? 'rotate-180 text-blue-600' : ''
                        }`}
                />
            </button>

            <ul
                id={listboxId}
                role="listbox"
                aria-labelledby={labelId}
                aria-activedescendant={activeOptionId}
                aria-hidden={!menuOpen}
                className={`absolute right-0 left-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto py-1.5 z-50 origin-top transition-all duration-150 ${menuOpen
                        ? 'opacity-100 scale-100 translate-y-0 visible pointer-events-auto'
                        : 'opacity-0 scale-95 -translate-y-1 invisible pointer-events-none'
                    }`}
            >
                {options.map((option, index) => {
                    const isSelected = option.value === value;
                    const isHighlighted = index === highlightedIndex;

                    return (
                        <li
                            key={option.value}
                            id={id ? `${id}-option-${index}` : undefined}
                            ref={(el) => {
                                optionRefs.current[index] = el;
                            }}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelect(option.value)}
                            className={`mx-1.5 px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 cursor-pointer transition-colors ${isSelected
                                    ? 'bg-blue-50 text-blue-800'
                                    : isHighlighted
                                        ? 'bg-gray-100 text-gray-900'
                                        : 'text-gray-800 hover:bg-gray-50'
                                }`}
                        >
                            <div className="min-w-0 flex-1 text-right">
                                <p
                                    className={`text-sm leading-snug truncate ${isSelected ? 'font-bold text-blue-800' : 'font-medium'
                                        }`}
                                >
                                    {option.label}
                                </p>
                                {option.sublabel && (
                                    <p
                                        className={`text-xs mt-0.5 truncate ${isSelected ? 'text-blue-600' : 'text-gray-500'
                                            }`}
                                    >
                                        {option.sublabel}
                                    </p>
                                )}
                            </div>

                            {isSelected && (
                                <Check className="w-4 h-4 text-blue-600 shrink-0" />
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}