import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const SECURITY_TIPS = [
    "Never share your OTP, PIN, or password with anyone – even SecureBank staff.",
    "Always check the browser address bar for https:// and the lock icon before logging in.",
    "Enable screen lock on your devices and avoid using public Wi‑Fi for banking.",
    "Log out after every session, especially on shared or public computers.",
    "Use a unique, strong password – never reuse passwords from other sites.",
    "Beware of phishing emails – SecureBank will never ask for your password.",
    "Keep your browser and OS up to date to protect against vulnerabilities.",
    "Set up account alerts to get notified of any unusual activity.",
];

export default function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [tipIndex, setTipIndex] = useState(0);

    // Rotate tips
    useEffect(() => {
        const iv = setInterval(() => setTipIndex(i => (i + 1) % SECURITY_TIPS.length), 5000);
        return () => clearInterval(iv);
    }, []);

    if (user) return <Navigate to="/dashboard" replace />;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const result = await login(email, password);
        setLoading(false);
        if (result.ok) {
            navigate('/dashboard');
        } else {
            if (result.error === 'INVALID_CREDENTIALS') setError('Invalid email or password. Please try again.');
            else if (result.error === 'MISSING_FIELDS') setError('Please enter both email and password.');
            else setError('Login failed. Please try again.');
        }
    };

    return (
        <div className="login-split">
            {/* LEFT: Dark branding panel */}
            <div className="login-left">
                <div className="login-brand">
                    <span className="brand-logo"><span className="brand-logo-accent">Secure</span>Bank</span>
                </div>

                <div className="login-headline">
                    <h2>Modern Banking,<br />Built on Trust</h2>
                    <p>Manage your accounts, transfer funds instantly, and track every transaction — all from one secure platform.</p>
                </div>

                <ul className="login-features">
                    <li><span className="feat-icon">🛡</span> Bank-grade Security</li>
                    <li><span className="feat-icon">⚡</span> Instant Transfers</li>
                    <li><span className="feat-icon">💲</span> 24/7 Account Access</li>
                </ul>

                <div className="login-tip-bar">
                    <ul id="security-tips">
                        {SECURITY_TIPS.map((tip, i) => (
                            <li key={i} className={i === tipIndex ? 'active' : ''}>{tip}</li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* RIGHT: Light form panel */}
            <div className="login-right">
                <div className="login-form-wrap">
                    <h1>Welcome back</h1>
                    <p className="login-sub">Sign in to your account to continue</p>

                    {error && (
                        <div className="flash-messages">
                            <div className="flash-message flash-error">{error}</div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="form-group">
                            <label htmlFor="email">Email address</label>
                            <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus placeholder="you@example.com" className="form-control" />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter your password" className="form-control" />
                        </div>
                        <button type="submit" className="btn btn-primary btn-login" disabled={loading}>
                            {loading ? 'Signing in…' : 'Sign in'}
                        </button>
                    </form>

                    <div className="demo-info">
                        <p><strong>Demo credentials</strong></p>
                        <p>Email: john.doe@email.com</p>
                        <p>Password: password123</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
