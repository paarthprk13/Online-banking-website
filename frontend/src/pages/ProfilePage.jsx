import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { getProfile } from '../api.js';

export default function ProfilePage() {
    const [customer, setCustomer] = useState(null);
    const [accounts, setAccounts] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [unmasked, setUnmasked] = useState({});

    useEffect(() => {
        getProfile().then(({ data }) => {
            if (data.ok) {
                setCustomer(data.customer);
                setAccounts(data.accounts || []);
            } else {
                setError('Failed to load profile.');
            }
            setLoading(false);
        }).catch(() => { setError('Network error.'); setLoading(false); });
    }, []);

    const primaryAccount = accounts.length > 0 ? accounts[0] : null;

    const copyToClipboard = (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => alert('Copied to clipboard')).catch(() => alert('Unable to copy'));
        } else {
            const tmp = document.createElement('input');
            tmp.value = text;
            document.body.appendChild(tmp);
            tmp.select();
            try { document.execCommand('copy'); alert('Copied to clipboard'); } catch { alert('Unable to copy'); }
            document.body.removeChild(tmp);
        }
    };

    const toggleMask = (key, fullValue) => {
        setUnmasked(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const maskValue = (key, fullValue) => {
        if (unmasked[key]) return fullValue;
        if (!fullValue) return 'N/A';
        return '•••• •••• ' + fullValue.slice(-4);
    };

    const formatDate = (d) => {
        if (!d) return 'N/A';
        return new Date(d).toISOString().substring(0, 10);
    };

    return (
        <div className="dashboard-page">
            <Navbar />
            <div className="dashboard-shell">
                <section className="fin-card">
                    <header className="section-header">
                        <div className="profile-title">
                            <h2 style={{ margin: 0 }}>{customer?.full_name || 'User'}</h2>
                            <span className="verified-badge-small">Verified Account</span>
                        </div>
                        <Link to="/dashboard" className="btn btn-outline">Back</Link>
                    </header>
                    <p className="section-subtitle" style={{ marginTop: -8 }}>Personal and banking details secured by SecureBank</p>

                    {loading ? (
                        <p style={{ color: '#94a3b8' }}>Loading profile…</p>
                    ) : error ? (
                        <p style={{ color: '#ef4444' }}>{error}</p>
                    ) : (
                        <>
                            <div className="profile-grid">
                                <section className="fin-card fin-card-light">
                                    <h2>Personal Information</h2>
                                    <div className="profile-row">
                                        <span className="label">Full Name</span>
                                        <span className="value">{customer?.full_name || 'N/A'}</span>
                                    </div>
                                    <div className="profile-row">
                                        <span className="label">Email</span>
                                        <span className="value">{customer?.email || 'N/A'}</span>
                                    </div>
                                    <div className="profile-row">
                                        <span className="label">Phone</span>
                                        <span className="value">{customer?.phone || '+91 90498 35664'}</span>
                                    </div>
                                    <div className="profile-row">
                                        <span className="label">Customer Since</span>
                                        <span className="value">{formatDate(customer?.created_at)}</span>
                                    </div>
                                </section>

                                <section className="fin-card fin-card-inset">
                                    <h2>Banking Details</h2>
                                    {primaryAccount ? (
                                        <>
                                            <div className="profile-row">
                                                <span className="label">Primary Account Type</span>
                                                <span className="value">{primaryAccount.account_type || 'N/A'}</span>
                                            </div>
                                            <div className="profile-row">
                                                <span className="label">Account Number</span>
                                                <div className="value value-sensitive">
                                                    {primaryAccount.account_number ? (
                                                        <>
                                                            <span className="mono masked">{maskValue('acct', primaryAccount.account_number)}</span>
                                                            <button type="button" className="icon-btn" onClick={() => toggleMask('acct', primaryAccount.account_number)} aria-label="Show/Hide">
                                                                Show/Hide
                                                            </button>
                                                            <button type="button" className="icon-btn" onClick={() => copyToClipboard(primaryAccount.account_number)} aria-label="Copy">
                                                                Copy
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <span style={{ color: '#94a3b8' }}>Not available</span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="profile-row">
                                                <span className="label">IFSC Code</span>
                                                <div className="value value-sensitive">
                                                    {primaryAccount.ifsc_code ? (
                                                        <>
                                                            <span className="mono">{primaryAccount.ifsc_code}</span>
                                                            <button type="button" className="icon-btn" onClick={() => copyToClipboard(primaryAccount.ifsc_code)} aria-label="Copy IFSC">
                                                                Copy
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <span style={{ color: '#94a3b8' }}>Not available</span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="profile-row">
                                                <span className="label">Branch</span>
                                                <span className="value">{primaryAccount.branch_name || 'Not available'}</span>
                                            </div>
                                        </>
                                    ) : (
                                        <p style={{ color: '#94a3b8' }}>No active accounts found.</p>
                                    )}
                                </section>
                            </div>

                            {accounts.length > 1 && (
                                <div className="fin-card" style={{ marginTop: 24 }}>
                                    <h2>All Linked Accounts</h2>
                                    <div className="fin-table-wrap">
                                        <table className="fin-table">
                                            <thead>
                                                <tr>
                                                    <th>Account ID</th>
                                                    <th>Type</th>
                                                    <th>Account Number</th>
                                                    <th>IFSC</th>
                                                    <th>Branch</th>
                                                    <th>Balance</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {accounts.map(acc => (
                                                    <tr key={acc.account_id}>
                                                        <td>#{acc.account_id}</td>
                                                        <td>{acc.account_type}</td>
                                                        <td className="mono">{acc.account_number ? '•••• •••• ' + acc.account_number.slice(-4) : 'N/A'}</td>
                                                        <td className="mono">{acc.ifsc_code || 'N/A'}</td>
                                                        <td>{acc.branch_name || 'N/A'}</td>
                                                        <td>${Number(acc.balance).toFixed(2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
