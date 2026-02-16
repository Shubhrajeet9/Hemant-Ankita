import { useState, useEffect, useCallback } from 'react';
import { MANUAL_IMAGE_IDS, SPREAD_IMAGES, buildImageList, gdriveImgUrl } from './data/images';
import Gallery from './components/Gallery';
import Loader from './components/Loader';
import Cover from './components/Cover';
import SpreadFull from './components/SpreadFull';
import SpreadDuo from './components/SpreadDuo';
import PhotoStrip from './components/PhotoStrip';

import Lightbox from './components/Lightbox';
import Footer from './components/Footer';
import PageIndicator from './components/PageIndicator';

const SECTIONS = ['cover', 'spread1', 'spread2', 'spread3', 'strip', 'gallery'];

export default function App() {
    const [loading, setLoading] = useState(true);
    const [allImages, setAllImages] = useState([]);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIdx, setLightboxIdx] = useState(0);

    useEffect(() => {
        const images = buildImageList(MANUAL_IMAGE_IDS);
        setAllImages(images);
        const timer = setTimeout(() => setLoading(false), 1200);
        return () => clearTimeout(timer);
    }, []);

    // 3D page-turn scroll effects on spread sections


    const openLightbox = useCallback((idx) => {
        setLightboxIdx(idx);
        setLightboxOpen(true);
        document.body.style.overflow = 'hidden';
    }, []);

    const closeLightbox = useCallback(() => {
        setLightboxOpen(false);
        document.body.style.overflow = '';
    }, []);

    const lightboxNav = useCallback((dir) => {
        setLightboxIdx(prev => (prev + dir + allImages.length) % allImages.length);
    }, [allImages.length]);

    return (
        <>
            <Loader visible={loading} />
            <PageIndicator sections={SECTIONS} />

            <Cover id="cover" imageId={SPREAD_IMAGES.hero} />

            <SpreadFull
                id="spread1"
                pageNum="02"
                imageId={SPREAD_IMAGES.spread1}
                chapter="Chapter One"
                title={<>The Beginning<br />of Forever</>}
                quote="Every love story is beautiful, but ours is my favorite."
            />

            <SpreadDuo
                id="spread2"
                pageNum="03"
                imageId={SPREAD_IMAGES.spread2}
                bigNum="02"
                label="Chapter Two"
                title="In All the World"
                quote="In all the world, there is no heart for me like yours. In all the world, there is no love for you like mine."
            />

            <SpreadDuo
                id="spread3"
                pageNum="04"
                imageId={SPREAD_IMAGES.bride}
                bigNum="03"
                label="The Bride"
                title="Ankita"
                quote="She wore grace like a crown, and love like a veil — radiant, timeless, unforgettable."
                reversed
            />

            <PhotoStrip
                id="strip"
                images={[
                    { id: SPREAD_IMAGES.strip1, label: 'Moments' },
                    { id: SPREAD_IMAGES.strip2, label: 'Together' },
                    { id: SPREAD_IMAGES.strip3, label: 'Forever' },
                ]}
            />

            <Gallery
                id="gallery"
                allImages={allImages}
                onImageClick={openLightbox}
            />

            <Lightbox
                open={lightboxOpen}
                images={allImages}
                currentIdx={lightboxIdx}
                onClose={closeLightbox}
                onNav={lightboxNav}
            />

            <Footer />
        </>
    );
}
