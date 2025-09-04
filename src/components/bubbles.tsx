
'use client';

import { useState, useEffect, useMemo } from 'react';

export const Bubbles = () => {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const bubbles = useMemo(() => {
        if (!isMounted) return [];
        return Array.from({ length: 10 }).map((_, i) => ({
            id: i,
            style: {
                left: `${Math.random() * 100}%`,
                width: `${Math.random() * 60 + 20}px`,
                height: `${Math.random() * 60 + 20}px`,
                animationDuration: `${Math.random() * 10 + 15}s`,
                animationDelay: `${Math.random() * 5}s`,
            },
        }));
    }, [isMounted]);

    if (!isMounted) {
        return null;
    }
    
    return (
        <div className="bubbles" aria-hidden="true">
            {bubbles.map(bubble => (
                <div 
                    key={bubble.id} 
                    className="bubble"
                    style={bubble.style}
                />
            ))}
        </div>
    );
}

    