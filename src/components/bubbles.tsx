
'use client';

export const Bubbles = () => {
    // This component is purely decorative and won't render on the server.
    if (typeof window === 'undefined') {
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
