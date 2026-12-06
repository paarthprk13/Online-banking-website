import { useState, useEffect } from 'react';

export default function FlashMessage({ message, type = 'success', onClose }) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            if (onClose) onClose();
        }, 5000);
        return () => clearTimeout(timer);
    }, [onClose]);

    if (!visible || !message) return null;

    return (
        <div className="flash-messages">
            <div className={`flash-message flash-${type}`}>
                {message}
                <button onClick={() => { setVisible(false); if (onClose) onClose(); }} style={{ background: 'none', border: 'none', color: 'inherit', marginLeft: 12, cursor: 'pointer', fontSize: 16 }}>×</button>
            </div>
        </div>
    );
}
