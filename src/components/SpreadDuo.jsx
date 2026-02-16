import { useRef } from 'react';
import { gdriveImgUrl, gdriveFallbackUrl } from '../data/images';
import useScrollReveal from '../hooks/useScrollReveal';

export default function SpreadDuo({ id, pageNum, imageId, bigNum, label, title, quote, reversed }) {
    const photoRef = useRef(null);
    const contentRef = useRef(null);
    useScrollReveal(photoRef);
    useScrollReveal(contentRef);

    const photo = (
        <div className={`spread-duo__photo ${reversed ? 'reveal-right' : 'reveal-left'}`} ref={photoRef}>
            <img
                src={gdriveImgUrl(imageId, 1600)}
                alt={title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => { e.target.src = gdriveFallbackUrl(imageId); }}
            />
        </div>
    );

    const content = (
        <div className={`spread-duo__content ${reversed ? 'reveal-left' : 'reveal-right'}`} ref={contentRef}>
            <div className="spread-duo__big-num">{bigNum}</div>
            <p className="spread-duo__label">{label}</p>
            <h2 className="spread-duo__title">{title}</h2>
            <blockquote className="spread-duo__quote">"{quote}"</blockquote>
            <div className="spread-duo__ornament">✦ ✦ ✦</div>
        </div>
    );

    return (
        <section
            className="spread-duo mag-page"
            id={id}
            style={reversed ? { direction: 'rtl' } : undefined}
        >
            <div className="mag-page__number" style={reversed ? { direction: 'ltr' } : undefined}>
                Page {pageNum}
            </div>
            {reversed ? (
                <>
                    <div style={{ direction: 'ltr' }}>{content}</div>
                    <div style={{ direction: 'ltr' }}>{photo}</div>
                </>
            ) : (
                <>
                    {photo}
                    {content}
                </>
            )}
        </section>
    );
}
