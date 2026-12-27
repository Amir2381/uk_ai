'use client';

import { useId } from 'react';

export default function PasswordPeekToggle({
    isVisible,
    onToggle,
    disabled = false,
}) {
    const clipId = useId();

    const label = isVisible ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور';

    return (
        <button
            type="button"
            onClick={onToggle}
            disabled={disabled}
            aria-label={label}
            aria-pressed={isVisible}
            title={label}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 ${disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : isVisible
                        ? 'bg-blue-50 hover:bg-blue-100 cursor-pointer'
                        : 'bg-slate-100 hover:bg-blue-50 cursor-pointer'
                }`}
        >
            <svg
                viewBox="0 0 48 48"
                className="w-8 h-8 overflow-visible select-none"
                aria-hidden="true"
            >
                <defs>
                    <clipPath id={clipId}>
                        <circle cx="24" cy="24" r="21" />
                    </clipPath>
                </defs>

                <circle
                    cx="24"
                    cy="24"
                    r="21"
                    fill={isVisible ? '#eff6ff' : '#f1f5f9'}
                    stroke={isVisible ? '#93c5fd' : '#cbd5e1'}
                    strokeWidth="1.75"
                    className="transition-colors duration-300"
                />

                <g clipPath={`url(#${clipId})`}>
                    <circle cx="11.5" cy="24" r="3.4" fill="#dbeafe" stroke="#64748b" strokeWidth="1.3" />
                    <circle cx="36.5" cy="24" r="3.4" fill="#dbeafe" stroke="#64748b" strokeWidth="1.3" />

                    <circle cx="24" cy="25" r="13.5" fill="#ffffff" stroke="#475569" strokeWidth="1.6" />

                    <path
                        d="M 11 21.5 C 12 12.5, 20 9.5, 24 9.5 C 28 9.5, 36 12.5, 37 21.5 C 33.5 17.8, 28.8 16.5, 24 16.5 C 19.2 16.5, 14.5 17.8, 11 21.5 Z"
                        fill="#2563eb"
                    />

                    <ellipse cx="15.5" cy="28.2" rx="2.3" ry="1.3" fill="#bfdbfe" opacity="0.85" />
                    <ellipse cx="32.5" cy="28.2" rx="2.3" ry="1.3" fill="#bfdbfe" opacity="0.85" />

                    <circle cx="18.8" cy="24" r="3.6" fill="#f8fafc" stroke="#334155" strokeWidth="1.3" />
                    <circle cx="29.2" cy="24" r="3.6" fill="#f8fafc" stroke="#334155" strokeWidth="1.3" />

                    <g
                        style={{
                            transform: isVisible
                                ? 'translate(1.6px, -0.4px)'
                                : 'translate(0px, 0px)',
                            transition: 'transform 300ms ease-out',
                        }}
                    >
                        <circle cx="18.8" cy="24" r="1.8" fill="#0f172a" />
                        <circle cx="19.5" cy="23.2" r="0.6" fill="#ffffff" />
                        <circle cx="29.2" cy="24" r="1.8" fill="#0f172a" />
                        <circle cx="29.9" cy="23.2" r="0.6" fill="#ffffff" />
                    </g>

                    <path
                        d={
                            isVisible
                                ? 'M 20.6 31.2 Q 24 34 27.4 31.2'
                                : 'M 21.5 31.8 Q 24 31.8 26.5 31.8'
                        }
                        fill="none"
                        stroke="#334155"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                    />

                    <g
                        style={{
                            transform: isVisible
                                ? 'translate(-4px, 11.5px) rotate(-18deg)'
                                : 'translate(0px, 0px) rotate(0deg)',
                            transformOrigin: '16px 26px',
                            transition: 'transform 300ms ease-out',
                        }}
                    >
                        <rect
                            x="11.2"
                            y="19.2"
                            width="11.2"
                            height="12.2"
                            rx="5.4"
                            fill="#3b82f6"
                            stroke="#1d4ed8"
                            strokeWidth="1.5"
                        />
                        <line
                            x1="15"
                            y1="20.5"
                            x2="15"
                            y2="24.2"
                            stroke="#93c5fd"
                            strokeWidth="1.1"
                            strokeLinecap="round"
                        />
                        <line
                            x1="18.5"
                            y1="20.5"
                            x2="18.5"
                            y2="24.2"
                            stroke="#93c5fd"
                            strokeWidth="1.1"
                            strokeLinecap="round"
                        />
                    </g>

                    <g
                        style={{
                            transform: isVisible
                                ? 'translate(3px, 8.5px) rotate(16deg)'
                                : 'translate(0px, 0px) rotate(0deg)',
                            transformOrigin: '32px 26px',
                            transition: 'transform 300ms ease-out',
                        }}
                    >
                        <rect
                            x="25.6"
                            y="19.2"
                            width="11.2"
                            height="12.2"
                            rx="5.4"
                            fill="#3b82f6"
                            stroke="#1d4ed8"
                            strokeWidth="1.5"
                        />
                        <line
                            x1="29.5"
                            y1="20.5"
                            x2="29.5"
                            y2="24.2"
                            stroke="#93c5fd"
                            strokeWidth="1.1"
                            strokeLinecap="round"
                        />
                        <line
                            x1="33"
                            y1="20.5"
                            x2="33"
                            y2="24.2"
                            stroke="#93c5fd"
                            strokeWidth="1.1"
                            strokeLinecap="round"
                        />
                    </g>
                </g>
            </svg>
        </button>
    );
}