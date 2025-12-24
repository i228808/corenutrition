
"use client"

import React from "react"

const AnimatedLogo = () => {
    return (
        <div className="flex items-center gap-x-2 group">
            <div className="relative w-10 h-10 flex items-center justify-center">
                {/* Glow Effect */}
                <div className="absolute inset-0 bg-brand-lime/10 rounded-full blur-md group-hover:bg-brand-lime/30 transition-all duration-300" />

                <svg
                    width="40"
                    height="40"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="relative z-10"
                >
                    {/* Static Upper Arm */}
                    <path
                        d="M8 21C8 21 9 14 13 12C17 10 20 13 20 13"
                        stroke="#D4FF00"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                    />

                    {/* Animated Forearm & Dumbbell */}
                    <g className="origin-[20px_13px] animate-[curl_2s_ease-in-out_infinite]">
                        <path
                            d="M20 13L23 9"
                            stroke="#D4FF00"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                        {/* Dumbbell */}
                        <path
                            d="M21.5 7.5L24.5 10.5M20.5 6.5L19.5 8.5M25.5 9.5L24.5 11.5"
                            stroke="#D4FF00"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                    </g>
                </svg>
            </div>

            <div className="flex flex-col leading-none">
                <span className="font-display font-bold text-xl tracking-wider text-white group-hover:text-brand-lime transition-colors">
                    CORENUTRITION
                </span>
                <span className="font-sans text-[0.65rem] tracking-[0.2em] text-brand-grey group-hover:text-brand-white transition-colors">
                    ELITE PERFORMANCE
                </span>
            </div>
        </div>
    )
}

export default AnimatedLogo
