
'use client';

import { cn } from "@/lib/utils";

export const Bubbles = () => {
    return (
        <div className="bubbles fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
            {Array.from({ length: 20 }).map((_, i) => (
                <div 
                    key={i} 
                    className="bubble animate-bubble"
                />
            ))}
        </div>
    )
}
