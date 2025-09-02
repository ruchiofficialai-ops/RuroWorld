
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
        <div className="bubbles">
            {Array.from({ length: 10 }).map((_, i) => (
                <div 
                    key={i} 
                    className="bubble"
                />
            ))}
        </div>
    )
}
