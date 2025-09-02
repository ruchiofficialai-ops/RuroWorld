
'use client';

import { useState, useEffect } from 'react';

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
            {Array.from({ length: 15 }).map((_, i) => (
                <div 
                    key={i} 
                    className="bubble"
                />
            ))}
        </div>
    )
}
