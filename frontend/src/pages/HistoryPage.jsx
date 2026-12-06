import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import { getHistory } from '../api.js';

export default function HistoryPage() {
    const { accountId } = useParams();
    const [account, setAccount] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getHistory(accountId).then(({ data }) => {
            if (data.ok) {
                setAccount(data.account);
                setTransactions(data.transactions || []);
            } else {
                setError(data.error === 'NOT_FOUND' ? 'Account not found or access denied.' : 'Failed to load history.');
            }
            setLoading(false);
        }).catch(() => { setError('Network error.'); setLoading(false); });
    }, [accountId]);

    const formatDate = (ts) => {
        if (!ts) return 'N/A';
        const d = new Date(ts);
        return d.toISOString().replace('T', ' ').substring(0, 19);
    };

    return (
        <div className="dashboard-page">
            <Navbar />
            <div className="dashboard-shell">
                <section className="fin-card">
                    <header className="section-header">
                        <div>
                            <h2>Transaction History</h2>
                            {account && (
                                <p className="section-subtitle">
                                    Account #{account.account_id} · {account.account_type} · Balance: ${Number(account.balance).toFixed(2)}
                                </p>
                            )}
                        </div>
                        <Link to="/dashboard" className="btn btn-outline">Back</Link>
                    </header>

                    {loading ? (
                        <p style={{ color: '#94a3b8' }}>Loading transactions…</p>
                    ) : error ? (
                        <p style={{ color: '#ef4444' }}>{error}</p>
                    ) : transactions.length > 0 ? (
                        <div className="fin-table-wrap">
                            <table className="fin-table">
                                <thead>
                                    <tr>
                                        <th>Date/Time</th>
                                        <th>Transaction Type</th>
                                        <th>From Account</th>
                                        <th>To Account</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.map((t) => {
                                        const isDebit = t.from_account_id === parseInt(accountId);
                                        return (
                                            <tr key={t.transaction_id}>
                                                <td>{formatDate(t.transaction_timestamp)}</td>
                                                <td>{t.transaction_type}</td>
                                                <td>#{t.from_account_id || 'N/A'}</td>
                                                <td>#{t.to_account_id}</td>
                                                <td className={`amount-cell ${isDebit ? 'amount-negative' : 'amount-positive'}`}>
                                                    {isDebit ? '-' : '+'}${Number(t.amount).toFixed(2)}
                                                </td>
                                                <td>
                                                    <span className={`status-badge status-${(t.status || '').toLowerCase()}`}>
                                                        {t.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="no-accounts">
                            <p>No transaction history found for this account.</p>
                        </div>
                    )}

                    <div className="fin-hint">
                        <p><strong>Performance Note:</strong> Uses an indexed timestamp column for fast retrieval.</p>
                    </div>
                </section>
            </div>
        </div>
    );
}
