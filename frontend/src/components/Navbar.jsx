import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const dropdownRef = useRef(null);

    const firstName = user?.name?.split(' ')[0] || 'User';
    const initial = user?.name?.[0] || 'U';

    const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

    useEffect(() => {
        function handleClick(e) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        }
        document.addEventListener('click', handleClick);
        return () => document.removeEventListener('click', handleClick);
    }, []);

    const handleLogout = async () => {
        await logout();
    };

    return (
        <>
            <nav className="navbar dashboard-nav">
                <div className="nav-left">
                    <div className="logo-mark">SB</div>
                    <div className="logo-text">
                        <span>SecureBank</span>
                        <small>Digital Banking</small>
                    </div>
                </div>

                <div className="nav-center">
                    <div className="global-search">
                        <input type="text" placeholder="Search services, deposits, statements…" aria-label="Search banking services" />
                        <span className="search-icon">🔍</span>
                    </div>
                </div>

                <div className="nav-right">
                    <Link to="/dashboard" className={isActive('/dashboard')}>Home</Link>
                    <Link to="/profile" className={isActive('/profile')}>Accounts</Link>
                    <Link to="/transfer" className={isActive('/transfer')}>Send Money</Link>

                    <button className="icon-btn nav-icon" aria-label="Notifications" onClick={() => setNotifOpen(true)}>
                        <span className="icon-bell">🔔</span>
                        <span className="notification-badge">3</span>
                    </button>
                    <button className="icon-btn nav-icon" aria-label="Help & Support" onClick={() => setHelpOpen(true)}>
                        <span>❓</span>
                    </button>

                    <div className="user-profile-dropdown" ref={dropdownRef}>
                        <button className="user-avatar-btn" onClick={() => setDropdownOpen(!dropdownOpen)} aria-label="User menu">
                            <div className="user-avatar"><span>{initial}</span></div>
                            <span className="user-name-short">{firstName}</span>
                            <span className="dropdown-arrow">▼</span>
                        </button>
                        <div className={`user-dropdown-menu${dropdownOpen ? ' show' : ''}`}>
                            <Link to="/profile" onClick={() => setDropdownOpen(false)}>👤 My Profile</Link>
                            <Link to="/dashboard" onClick={() => setDropdownOpen(false)}>🏠 Dashboard</Link>
                            <Link to="/transfer" onClick={() => setDropdownOpen(false)}>💸 Send Money</Link>
                            <div className="dropdown-divider"></div>
                            <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }}>🚪 Logout</a>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Notifications Modal */}
            {notifOpen && (
                <div className="modal" style={{ display: 'flex' }} onClick={(e) => { if (e.target === e.currentTarget) setNotifOpen(false); }}>
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Notifications</h3>
                            <button className="modal-close" onClick={() => setNotifOpen(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <div className="notification-item">
                                <div>
                                    <strong>Transaction Successful</strong>
                                    <p>Your transfer of $500.00 was completed</p>
                                    <small>2 hours ago</small>
                                </div>
                            </div>
                            <div className="notification-item">
                                <div>
                                    <strong>Security Alert</strong>
                                    <p>New login detected from Chrome browser</p>
                                    <small>1 day ago</small>
                                </div>
                            </div>
                            <div className="notification-item">
                                <div>
                                    <strong>Statement Ready</strong>
                                    <p>Your monthly statement is available for download</p>
                                    <small>3 days ago</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Help Modal */}
            {helpOpen && (
                <div className="modal" style={{ display: 'flex' }} onClick={(e) => { if (e.target === e.currentTarget) setHelpOpen(false); }}>
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Help &amp; Support</h3>
                            <button className="modal-close" onClick={() => setHelpOpen(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            <p style={{ color: '#cbd5e1', marginBottom: 14 }}>Need assistance? We're here to help.</p>
                            <div className="help-options">
                                <a href="#" className="help-link" onClick={(e) => e.preventDefault()}>📞 Contact Support</a>
                                <a href="#" className="help-link" onClick={(e) => e.preventDefault()}>💬 Live Chat</a>
                                <a href="#" className="help-link" onClick={(e) => e.preventDefault()}>❓ FAQ</a>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
