import { useEffect, useCallback } from 'react';

export default function Lightbox({ open, images, currentIdx, onClose, onNav }) {
    // Keyboard
    useEffect(() => {
        if (!open) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') onNav(-1);
            if (e.key === 'ArrowRight') onNav(1);
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [open, onClose, onNav]);

    // Touch swipe
    let touchX = 0;
    const handleTouchStart = (e) => { touchX = e.touches[0].clientX; };
    const handleTouchEnd = (e) => {
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) {
            dx < 0 ? onNav(1) : onNav(-1);
        }
    };

    if (!images.length) return null;
    const current = images[currentIdx];
    if (!current) return null;

    return (
        <div
            className={`lightbox${open ? ' active' : ''}`}
            id="lightbox"
            onClick={(e) => {
                if (e.target.classList.contains('lightbox') || e.target.classList.contains('lightbox__image-wrap')) {
                    onClose();
                }
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            <button className="lightbox__close" onClick={onClose} aria-label="Close">✕</button>
            <button className="lightbox__nav lightbox__nav--prev" onClick={() => onNav(-1)} aria-label="Previous">‹</button>
            <button className="lightbox__nav lightbox__nav--next" onClick={() => onNav(1)} aria-label="Next">›</button>
            <div className="lightbox__image-wrap">
                <img src={current.url} alt={current.name} />
            </div>
            <div className="lightbox__counter">{currentIdx + 1} / {images.length}</div>
        </div>
    );
}
