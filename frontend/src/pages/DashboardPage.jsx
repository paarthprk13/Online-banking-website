import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import FlashMessage from '../components/FlashMessage.jsx';
import { getDashboard, getForecast, postTransfer } from '../api.js';

export default function DashboardPage() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [flash, setFlash] = useState(null);
    const [forecastHtml, setForecastHtml] = useState(null);
    const [transferOption, setTransferOption] = useState('own');
    const [demoAccounts, setDemoAccounts] = useState([]);

    // Transfer form state
    const [fromAccount, setFromAccount] = useState('');
    const [toAccount, setToAccount] = useState('');
    const [beneficiaryName, setBeneficiaryName] = useState('');
    const [ifsc, setIfsc] = useState('');
    const [amount, setAmount] = useState('');
    const [bankName, setBankName] = useState('');
    const [transferring, setTransferring] = useState(false);

    useEffect(() => {
        getDashboard().then(({ data: d }) => {
            if (d.ok) {
                setData(d);
                setDemoAccounts(d.demo_accounts || []);
            }
            else setError('Failed to load dashboard.');
        }).catch(() => setError('Network error.'));
    }, []);

    const prefillBeneficiary = (acc) => {
        setTransferOption('other');
        setToAccount(acc.account_number);
        setBeneficiaryName(acc.full_name);
        setIfsc(acc.ifsc_code);
        setBankName(acc.branch_name);
    };

    const toggleBalance = (accountId) => {
        const el = document.getElementById(`balance-${accountId}`);
        const btn = document.getElementById(`toggle-${accountId}`);
        if (!el) return;
        const full = el.getAttribute('data-full');
        const isHidden = el.getAttribute('data-hidden') === 'true';
        if (isHidden) {
            el.textContent = full;
            el.setAttribute('data-hidden', 'false');
            btn.textContent = '👁‍🗨';
        } else {
            el.textContent = '••••••';
            el.setAttribute('data-hidden', 'true');
            btn.textContent = '👁';
        }
    };

    const copyAccountNumber = (num, btnEl) => {
        const showToast = (b, ok) => {
            const orig = b.textContent;
            b.textContent = ok ? '✓ Copied!' : '❌ Failed';
            b.style.background = ok ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)';
            b.style.color = ok ? '#10b981' : '#ef4444';
            setTimeout(() => { b.textContent = orig; b.style.background = ''; b.style.color = ''; }, 2000);
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(num).then(() => showToast(btnEl, true)).catch(() => fallbackCopy(num, btnEl, showToast));
        } else {
            fallbackCopy(num, btnEl, showToast);
        }
    };

    const fallbackCopy = (text, btn, showToast) => {
        const tmp = document.createElement('input');
        tmp.value = text;
        document.body.appendChild(tmp);
        tmp.select();
        try { const ok = document.execCommand('copy'); showToast(btn, ok); } catch { showToast(btn, false); }
        document.body.removeChild(tmp);
    };

    const loadForecast = () => {
        if (!data?.accounts?.length) {
            setForecastHtml('<p style="font-size:11px; color:#ef4444;">No active accounts for analysis.</p>');
            return;
        }
        const aid = data.accounts[0].account_id;
        setForecastHtml('<p style="font-size:12px; color:#94a3b8;">🤖 Analyzing data...</p>');

        getForecast(aid).then(({ data: d }) => {
            if (d.ok && d.predictions && d.predictions.length > 0) {
                let html = '<div style="margin-top:10px;">';
                d.predictions.forEach(p => {
                    html += `<div class="forecast-row"><span class="forecast-date">${p.date.split('-').slice(1).join('/')}</span><span class="forecast-value">$${Number(p.predicted_balance).toLocaleString()}</span></div>`;
                });
                html += '</div>';
                setForecastHtml(html);
            } else {
                setForecastHtml('<p style="font-size:11px; color:#94a3b8;">Not enough transaction history for prediction yet.</p>');
            }
        }).catch(() => {
            setForecastHtml('<p style="font-size:11px; color:#ef4444;">Error connecting to AI service.</p>');
        });
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        if (!fromAccount || !toAccount || !beneficiaryName || !ifsc || !amount || !bankName) {
            setFlash({ message: 'All fields are required.', type: 'error' });
            return;
        }
        setTransferring(true);
        try {
            const { data: d } = await postTransfer({
                from_account_id: parseInt(fromAccount),
                to_account_number: toAccount,
                beneficiary_name: beneficiaryName,
                ifsc,
                amount: parseFloat(amount),
                bank_name: bankName,
            });
            if (d.ok) {
                let msg = d.message || 'Transfer successful!';
                if (d.ai_risk_warning) msg += ' (⚠️ AI Alert: This amount is unusually high for your pattern)';
                setFlash({ message: msg, type: 'success' });
                // Refresh dashboard data
                const { data: refreshed } = await getDashboard();
                if (refreshed.ok) setData(refreshed);
                setToAccount(''); setBeneficiaryName(''); setIfsc(''); setAmount(''); setBankName('');
            } else {
                setFlash({ message: d.message || d.error || 'Transfer failed.', type: 'error' });
            }
        } catch {
            setFlash({ message: 'Network error during transfer.', type: 'error' });
        }
        setTransferring(false);
    };

    if (error) return <div className="dashboard-page"><Navbar /><div className="dashboard-shell"><p style={{ color: '#ef4444' }}>{error}</p></div></div>;
    if (!data) return <div className="dashboard-page"><Navbar /><div className="dashboard-shell"><p style={{ color: '#94a3b8' }}>Loading dashboard…</p></div></div>;

    const { user_name, last_login, accounts } = data;

    return (
        <div className="dashboard-page">
            <Navbar />
            {flash && <FlashMessage message={flash.message} type={flash.type} onClose={() => setFlash(null)} />}
            <div className="dashboard-shell">
                {/* Welcome Section */}
                <section className="welcome-card">
                    <div className="welcome-content">
                        <p className="welcome-label">Welcome back,</p>
                        <h1>{user_name}</h1>
                        <p className="last-login-text">
                            {last_login ? <>Last login: <strong>{last_login}</strong></> : 'First time logging in'}
                        </p>
                    </div>
                    <div className="welcome-meta">
                        <span className="secure-pill">Banking-grade security</span>
                        <span className="verified-badge-small">Verified Account</span>
                    </div>
                </section>

                <div className="dashboard-grid">
                    {/* Account Overview */}
                    <section className="account-card-main">
                        <header className="section-header">
                            <div>
                                <h2>Account Overview</h2>
                                <p className="section-subtitle">Your primary savings &amp; current accounts</p>
                            </div>
                        </header>

                        {accounts.length > 0 ? accounts.map((account, idx) => (
                            <div key={account.account_id}>
                                <div className={`account-main-body${idx > 0 ? ' account-secondary' : ''}`}>
                                    <div className="account-meta">
                                        <div className="account-type-badge">{account.account_type} Account</div>
                                        <p className="account-number">
                                            A/C: <span className="account-number-masked" data-full={account.account_number}>
                                                •••• •••• {account.account_number ? account.account_number.slice(-4) : '0000'}
                                            </span>
                                            <button className="copy-btn-small" onClick={(e) => copyAccountNumber(account.account_number, e.currentTarget)} aria-label="Copy account number">
                                                Copy
                                            </button>
                                        </p>
                                        <p className="account-branch">{account.branch_name || 'Main Branch'}</p>
                                    </div>
                                    <div className="account-balance-block">
                                        <p className="balance-label">Available Balance</p>
                                        <div className="balance-row">
                                            <span className="balance-value" id={`balance-${account.account_id}`} data-full={`$${Number(account.balance).toFixed(2)}`} data-hidden="true">••••••</span>
                                            <button type="button" className="icon-btn balance-toggle" onClick={() => toggleBalance(account.account_id)} aria-label="Show or hide balance" id={`toggle-${account.account_id}`}>
                                                👁
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="account-main-actions">
                                    <Link to={`/history/${account.account_id}`} className="btn btn-outline">Get Statement</Link>
                                    <Link to="/profile" className="btn btn-secondary">View Account Details</Link>
                                </div>
                                {idx < accounts.length - 1 && <hr className="account-divider" />}
                            </div>
                        )) : (
                            <div className="no-accounts"><p>No active accounts found. Please contact support.</p></div>
                        )}
                    </section>

                    {/* Quick Links */}
                    <aside className="quick-links-card">
                        <h2>Quick Links</h2>
                        <ul className="quick-links-list">
                            <li>
                                <Link to={accounts.length ? `/history/${accounts[0].account_id}` : '#'} className="quick-link-item">
                                    <span className="quick-link-icon">📜</span>
                                    <div><strong>Account Statement</strong><small>View transaction history</small></div>
                                </Link>
                            </li>
                            <li>
                                <Link to="/transfer" className="quick-link-item">
                                    <span className="quick-link-icon">💸</span>
                                    <div><strong>Send Money</strong><small>Transfer funds instantly</small></div>
                                </Link>
                            </li>
                            <li>
                                <Link to="/profile" className="quick-link-item">
                                    <span className="quick-link-icon">👤</span>
                                    <div><strong>My Profile</strong><small>Manage account settings</small></div>
                                </Link>
                            </li>
                        </ul>

                        <div className="ai-side-card" style={{ marginTop: '16px', marginBottom: '16px' }}>
                            <h2 style={{ fontSize: '14px', marginBottom: '8px' }}>Test Beneficiaries</h2>
                            <ul className="quick-links-list" style={{ gap: '4px' }}>
                                {demoAccounts.length > 0 ? demoAccounts.slice(0, 3).map(acc => (
                                    <li key={acc.account_id}>
                                        <a href="#" className="quick-link-item" style={{ padding: '6px', minHeight: 'auto' }} onClick={(e) => { e.preventDefault(); prefillBeneficiary(acc); }}>
                                            <span style={{ fontSize: '12px' }}>👤 {acc.full_name}</span>
                                        </a>
                                    </li>
                                )) : (
                                    <li style={{ fontSize: '11px', color: '#94a3b8' }}>No other accounts found.</li>
                                )}
                            </ul>
                        </div>

                        <div className="ai-side-card">
                            <p className="ai-badge-small">🤖 AI INSIGHTS</p>
                            <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 8px 0' }}>
                                Predicting your balance trend based on past 30 days.
                            </p>
                            <div id="ai-forecast-container">
                                {forecastHtml ? (
                                    <div dangerouslySetInnerHTML={{ __html: forecastHtml }} />
                                ) : (
                                    <button className="btn-ai-predict" onClick={loadForecast}>📈 Generate Forecast</button>
                                )}
                            </div>
                        </div>
                    </aside>

                    {/* Send Money Widget */}
                    <section className="send-money-card">
                        <header className="section-header">
                            <div>
                                <h2>Send Money</h2>
                                <p className="section-subtitle">Transfer securely within India or abroad</p>
                            </div>
                        </header>

                        <div className="transfer-options">
                            <button className={`transfer-option-btn${transferOption === 'own' ? ' active' : ''}`} onClick={() => setTransferOption('own')}>Own Account</button>
                            <button className={`transfer-option-btn${transferOption === 'other' ? ' active' : ''}`} onClick={() => setTransferOption('other')}>Other Bank Account</button>
                        </div>

                        <form onSubmit={handleTransfer} className="send-money-form">
                            <div className="form-group">
                                <label htmlFor="from_account_dashboard">From Account</label>
                                <select id="from_account_dashboard" value={fromAccount} onChange={e => setFromAccount(e.target.value)} required className="form-control">
                                    <option value="">Select your account</option>
                                    {accounts.map(a => (
                                        <option key={a.account_id} value={a.account_id}>
                                            {a.account_number} - {a.account_type} (${Number(a.balance).toFixed(2)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="to_account_dashboard">To Account</label>
                                <input id="to_account_dashboard" value={toAccount} onChange={e => setToAccount(e.target.value)} type="text" required pattern="[0-9]{12}" maxLength="12" placeholder="Enter 12-digit account number" className="form-control" />
                                <small className="form-hint">Enter beneficiary account number</small>
                            </div>

                            <div className="form-group">
                                <label htmlFor="beneficiary_name_dashboard">Beneficiary Name</label>
                                <input id="beneficiary_name_dashboard" value={beneficiaryName} onChange={e => setBeneficiaryName(e.target.value)} type="text" required placeholder="Enter beneficiary full name" className="form-control" />
                            </div>

                            <div className="form-row">
                                <div className="form-group half">
                                    <label htmlFor="ifsc_dashboard">IFSC Code</label>
                                    <input id="ifsc_dashboard" value={ifsc} onChange={e => setIfsc(e.target.value)} type="text" required minLength="11" maxLength="11" placeholder="e.g., SBIN0000123" className="form-control" />
                                </div>
                                <div className="form-group half">
                                    <label htmlFor="amount_dashboard">Amount</label>
                                    <input id="amount_dashboard" value={amount} onChange={e => setAmount(e.target.value)} type="number" required min="1" step="0.01" placeholder="0.00" className="form-control" />
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="bank_name_dashboard">Bank &amp; Branch</label>
                                <input id="bank_name_dashboard" value={bankName} onChange={e => setBankName(e.target.value)} type="text" required placeholder="e.g., State Bank of India, MG Road Branch" className="form-control" />
                            </div>

                            <button type="submit" className="btn btn-primary btn-full" disabled={transferring}>
                                <span>{transferring ? 'Processing…' : 'Proceed'}</span>
                                <span className="btn-arrow"></span>
                            </button>
                        </form>
                    </section>
                </div>
            </div>
        </div >
    );
}
