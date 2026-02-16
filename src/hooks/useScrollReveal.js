import { useEffect } from 'react';

/**
 * Adds IntersectionObserver-based scroll reveal.
 * When the element enters the viewport, 'visible' class is added.
 */
export default function useScrollReveal(ref, options = {}) {
    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: '0px 0px -40px 0px', ...options }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [ref]);
}
