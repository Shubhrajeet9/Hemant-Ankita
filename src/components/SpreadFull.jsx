import { useRef } from 'react';
import { gdriveImgUrl, gdriveFallbackUrl } from '../data/images';
import useScrollReveal from '../hooks/useScrollReveal';

export default function SpreadFull({ id, pageNum, imageId, chapter, title, quote }) {
    const ref = useRef(null);
    useScrollReveal(ref);

    return (
        <section className="spread-full mag-page reveal-scale" id={id} ref={ref}>
            <div className="mag-page__number">Page {pageNum}</div>
            <div className="spread-full__img">
                <img
                    src={gdriveImgUrl(imageId, 1920)}
                    alt="The couple"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.target.src = gdriveFallbackUrl(imageId); }}
                />
            </div>
            <div className="spread-full__text">
                <p className="spread-full__chapter">{chapter}</p>
                <h2 className="spread-full__title">{title}</h2>
                <blockquote className="spread-full__quote">"{quote}"</blockquote>
            </div>
        </section>
    );
}
