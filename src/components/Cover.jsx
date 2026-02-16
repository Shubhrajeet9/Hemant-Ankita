import { useEffect, useRef, useState } from 'react';
import { gdriveImgUrl, gdriveFallbackUrl } from '../data/images';

export default function Cover({ id, imageId }) {
    const [loaded, setLoaded] = useState(false);
    const imgRef = useRef(null);

    useEffect(() => {
        const img = imgRef.current;
        if (img && img.complete && img.naturalWidth > 0) {
            setLoaded(true);
        }
    }, []);

    return (
        <section className={`cover${loaded ? ' loaded' : ''}`} id={id}>
            <div className="cover__bg">
                <img
                    ref={imgRef}
                    src={gdriveImgUrl(imageId, 1920)}
                    alt="Hemant & Ankita"
                    referrerPolicy="no-referrer"
                    onLoad={() => setLoaded(true)}
                    onError={(e) => { e.target.src = gdriveFallbackUrl(imageId); }}
                />
            </div>
            <div className="cover__content">
                <p className="cover__label">A Wedding Story · Engagement Edition</p>
                <div className="cover__line"></div>
                <h1 className="cover__names">
                    Hemant
                    <span className="amp">& </span>
                    Ankita
                </h1>
                <p className="cover__subtitle">"Two souls, one heart, forever entwined."</p>
            </div>
            <div className="cover__bottom-ornament">
                <span>Engagement</span>
            </div>
            <div className="cover__scroll">
                <span>Turn the page</span>
                <div className="cover__scroll-line"></div>
            </div>
        </section>
    );
}
