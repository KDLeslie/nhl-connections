/* Purpose: Mount the optional account registration flow as a runnable frontend app. */
import { RegisterPage } from './components/RegisterPage/RegisterPage';
import { GuestEntryPage } from './pages/guest/GuestEntryPage';
import { LoginPage } from './pages/auth/LoginPage';
import './app.css';

export function App() {
  return (
    <main className="app-shell">
      <section className="hero-card hero-card--wide">
        <p className="eyebrow">ECE 493 Demo</p>
        <h1>Guest Play, Optional Accounts, and Secure Login</h1>
        <p className="hero-copy">
          Start a temporary guest session in one action from the main menu, create an
          optional account to preserve your identity long term, or securely sign back in to
          restore your saved progress and ELO.
        </p>
        <div className="status-row">
          <span className="status-pill">Guest Flow Live</span>
          <span className="status-copy">
            Proxying `/api` requests to the backend on port 3100.
          </span>
        </div>
      </section>

      <section className="panel-card">
        <GuestEntryPage />
      </section>

      <section className="panel-card">
        <RegisterPage />
      </section>

      <section className="panel-card">
        <LoginPage />
      </section>
    </main>
  );
}
