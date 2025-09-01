
'use client';

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export const Bubbles = () => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return null;
    }
    
    return (
        <div className="bubbles fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
            {Array.from({ length: 20 }).map((_, i) => (
                <div 
                    key={i} 
                    className={cn(
                        "bubble",
                        "animate-[bubble_25s_linear_infinite]"
                    )}
                    style={{
                        left: `${Math.random() * 100}%`,
                        width: `${Math.random() * 80 + 20}px`,
                        height: `${Math.random() * 80 + 20}px`,
                        animationDelay: `${Math.random() * 15}s`,
                        animationDuration: `${Math.random() * 10 + 10}s`,
                        // @ts-ignore
                        '--x-end': `${(Math.random() - 0.5) * 200}px`,
                    }}
                />
            ))}
        </div>
    )
}
