import { useEffect } from 'react';

export default function Loader({ visible }) {
    return (
        <div className={`loader${visible ? '' : ' hidden'}`} id="loader">
            <div className="loader__ornament">✦ ✦ ✦</div>
            <div className="loader__text">Opening your magazine</div>
        </div>
    );
}
