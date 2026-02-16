import { useState, useMemo } from 'react';
import { gdriveFallbackUrl } from '../data/images';

export default function Gallery({ id, allImages, onImageClick }) {
    const [visibleCount, setVisibleCount] = useState(25);
    const [loadingMore, setLoadingMore] = useState(false);

    // Group images to display
    const visibleImages = useMemo(() => {
        return allImages.slice(0, visibleCount);
    }, [allImages, visibleCount]);

    const handleLoadMore = () => {
        setLoadingMore(true);
        // Simulate slight delay for effect
        setTimeout(() => {
            setVisibleCount(prev => prev + 25);
            setLoadingMore(false);
        }, 500);
    };

    if (!allImages || allImages.length === 0) {
        return <div className="gallery-section"><div className="loader__text">Loading Collection...</div></div>;
    }

    return (
        <section id={id} className="gallery-section">
            <div className="gallery-header">
                <span className="gallery-header__subtitle">The Full Hearted Collection</span>
                <h2 className="gallery-header__title">Captured Moments</h2>
                <div className="gallery-header__line">✦</div>
            </div>

            <div className="gallery-masonry">
                {visibleImages.map((img, i) => (
                    <div key={img.id} className="gallery-item" onClick={() => onImageClick(i)}>
                        <img
                            src={img.thumbUrl}
                            alt={img.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => { e.target.src = gdriveFallbackUrl(img.id); }}
                        />
                        <div className="gallery-item__overlay">
                            <span>View</span>
                        </div>
                    </div>
                ))}
            </div>

            {visibleCount < allImages.length && (
                <div className="gallery-footer">
                    <button onClick={handleLoadMore} className="btn-load-more" disabled={loadingMore}>
                        {loadingMore ? 'Loading...' : `View More Memories (${allImages.length - visibleCount} remaining)`}
                    </button>
                </div>
            )}
        </section>
    );
}
