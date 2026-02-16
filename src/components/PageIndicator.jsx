import { useEffect, useState, useRef } from 'react';

export default function PageIndicator({ sections }) {
    const [active, setActive] = useState(sections[0]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActive(entry.target.id);
                    }
                });
            },
            { threshold: 0.4 }
        );

        sections.forEach((id) => {
            const el = document.getElementById(id);
            if (el) observer.observe(el);
        });

        return () => observer.disconnect();
    }, [sections]);

    const handleClick = (id) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <nav className="page-indicator" id="pageIndicator">
            {sections.map((id) => (
                <div
                    key={id}
                    className={`page-indicator__dot${active === id ? ' active' : ''}`}
                    data-section={id}
                    onClick={() => handleClick(id)}
                />
            ))}
        </nav>
    );
}
