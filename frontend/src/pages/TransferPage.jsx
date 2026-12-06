import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import FlashMessage from '../components/FlashMessage.jsx';
import { getDashboard, postTransfer } from '../api.js';

export default function TransferPage() {
    const navigate = useNavigate();
    const [accounts, setAccounts] = useState([]);
    const [flash, setFlash] = useState(null);
    const [loading, setLoading] = useState(true);
    const [transferring, setTransferring] = useState(false);
    const [demoAccounts, setDemoAccounts] = useState([]);

    // Form state
    const [fromAccount, setFromAccount] = useState('');
    const [toAccount, setToAccount] = useState('');
    const [beneficiaryName, setBeneficiaryName] = useState('');
    const [ifsc, setIfsc] = useState('');
    const [amount, setAmount] = useState('');
    const [bankName, setBankName] = useState('');

    useEffect(() => {
        getDashboard().then(({ data }) => {
            if (data.ok) {
                setAccounts(data.accounts || []);
                setDemoAccounts(data.demo_accounts || []);
            }
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const prefillBeneficiary = (acc) => {
        setToAccount(acc.account_number);
        setBeneficiaryName(acc.full_name);
        setIfsc(acc.ifsc_code);
        setBankName(acc.branch_name);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!fromAccount || !toAccount || !beneficiaryName || !ifsc || !amount || !bankName) {
            setFlash({ message: 'All fields are required.', type: 'error' });
            return;
        }
        setTransferring(true);
        try {
            const { data } = await postTransfer({
                from_account_id: parseInt(fromAccount),
                to_account_number: toAccount,
                beneficiary_name: beneficiaryName,
                ifsc,
                amount: parseFloat(amount),
                bank_name: bankName,
            });
            if (data.ok) {
                let msg = data.message || 'Transfer successful!';
                if (data.ai_risk_warning) msg += ' (⚠️ AI Alert: This amount is unusually high for your pattern)';
                setFlash({ message: msg, type: 'success' });
                setTimeout(() => navigate('/dashboard'), 2000);
            } else {
                setFlash({ message: data.message || data.error || 'Transfer failed.', type: 'error' });
            }
        } catch {
            setFlash({ message: 'Network error during transfer.', type: 'error' });
        }
        setTransferring(false);
    };

    return (
        <div className="dashboard-page">
            <Navbar />
            {flash && <FlashMessage message={flash.message} type={flash.type} onClose={() => setFlash(null)} />}
            <div className="dashboard-shell" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 320px', gap: '24px' }}>
                <section className="fin-card">
                    <header className="section-header">
                        <div><h2>Send Money</h2></div>
                        <span className="secure-pill">Secure Transfer</span>
                        <span className="ai-badge-header">🤖 AI Fraud Guard Active</span>
                    </header>

                    {loading ? (
                        <p style={{ color: '#94a3b8' }}>Loading accounts…</p>
                    ) : (
                        <form onSubmit={handleSubmit} className="send-money-form">
                            <div className="form-group">
                                <label htmlFor="from_account">From Account</label>
                                <select id="from_account" value={fromAccount} onChange={e => setFromAccount(e.target.value)} required className="form-control">
                                    <option value="">Select an account</option>
                                    {accounts.map(a => (
                                        <option key={a.account_id} value={a.account_id}>
                                            {a.account_number} - {a.account_type} (Balance: ${Number(a.balance).toFixed(2)})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label htmlFor="beneficiary_name">Beneficiary Name</label>
                                <input type="text" id="beneficiary_name" value={beneficiaryName} onChange={e => setBeneficiaryName(e.target.value)} required placeholder="Enter beneficiary full name" className="form-control" />
                            </div>

                            <div className="form-row">
                                <div className="form-group half">
                                    <label htmlFor="to_account">Beneficiary Account Number</label>
                                    <input type="text" id="to_account" value={toAccount} onChange={e => setToAccount(e.target.value)} required pattern="[0-9]{12}" maxLength="12" placeholder="Enter 12-digit account number" className="form-control" />
                                </div>
                                <div className="form-group half">
                                    <label htmlFor="ifsc">IFSC Code</label>
                                    <input type="text" id="ifsc" value={ifsc} onChange={e => setIfsc(e.target.value)} required minLength="11" maxLength="11" placeholder="e.g., ICIC0002002" className="form-control" />
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="bank_name">Bank &amp; Branch</label>
                                <input type="text" id="bank_name" value={bankName} onChange={e => setBankName(e.target.value)} required placeholder="e.g., State Bank of India, MG Road Branch" className="form-control" />
                            </div>

                            <div className="form-group">
                                <label htmlFor="amount">Amount</label>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <input type="number" id="amount" value={amount} onChange={e => setAmount(e.target.value)} required min="0.01" step="0.01" placeholder="Enter amount to transfer" className="form-control" />
                                    <button type="button" className="btn btn-outline" style={{ fontSize: '11px', whiteSpace: 'nowrap' }} onClick={() => setAmount('5000')}>AI Alert Test ($5000)</button>
                                </div>
                            </div>

                            <button type="submit" className="btn btn-primary btn-full" disabled={transferring}>
                                <span>{transferring ? 'Processing…' : 'Proceed'}</span>
                                <span className="btn-arrow"></span>
                            </button>
                        </form>
                    )}
                </section>

                <aside style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div style={{
                        background: 'rgba(30, 41, 59, 0.7)',
                        padding: '24px',
                        borderRadius: '16px',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(10px)'
                    }}>
                        <p style={{ color: '#94a3b8', fontSize: '11px', fontWeight: '700', marginBottom: '16px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            ⚠️ This is for demo testing only
                        </p>
                        <h2 style={{ fontSize: '18px', color: '#f8fafc', marginBottom: '20px', fontWeight: '600' }}>
                            Available Accounts to Transfer To
                        </h2>

                        <ul style={{ listStyleType: 'disc', paddingLeft: '20px', color: '#cbd5e1', fontSize: '14px', lineHeight: '1.8' }}>
                            {demoAccounts.map(acc => (
                                <li key={acc.account_id} style={{ marginBottom: '10px' }}>
                                    <button
                                        type="button"
                                        onClick={() => prefillBeneficiary(acc)}
                                        style={{
                                            background: 'none',
                                            border: 'none',
                                            padding: 0,
                                            color: 'inherit',
                                            textAlign: 'left',
                                            cursor: 'pointer',
                                            display: 'inline'
                                        }}
                                    >
                                        <strong style={{ color: '#fff', fontSize: '15px' }}>{acc.full_name}</strong>:
                                        Account #{acc.account_number} (IFSC: {acc.ifsc_code}, Branch: {acc.branch_name})
                                    </button>
                                </li>
                            ))}
                        </ul>

                        <div style={{ marginTop: '24px', padding: '16px', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '12px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
                            <p style={{ fontSize: '12px', color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: '8px', lineHeight: '1.4' }}>
                                <span>🤖</span> <strong>AI Tip:</strong> Use the "AI Alert Test" button on the left to see the fraud guard trigger!
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
