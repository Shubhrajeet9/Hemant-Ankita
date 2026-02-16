import { useRef } from 'react';
import { gdriveImgUrl } from '../data/images';
import useScrollReveal from '../hooks/useScrollReveal';

export default function PhotoStrip({ id, images }) {
    return (
        <section className="strip mag-page" id={id}>
            <div className="mag-page__number">Page 05</div>
            {images.map((img, i) => (
                <StripPhoto key={img.id} imageId={img.id} label={img.label} delay={i * 0.15} />
            ))}
        </section>
    );
}

function StripPhoto({ imageId, label, delay }) {
    const ref = useRef(null);
    useScrollReveal(ref);

    return (
        <div
            className="strip__photo reveal-scale"
            ref={ref}
            style={{ transitionDelay: `${delay}s` }}
        >
            <img src={gdriveImgUrl(imageId, 1200)} alt={label} loading="lazy" referrerPolicy="no-referrer" />
            <span className="strip__photo--label">{label}</span>
        </div>
    );
}
