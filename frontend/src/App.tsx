/* Purpose: Mount the optional account registration flow as a runnable frontend app. */
import { RegisterPage } from './components/RegisterPage/RegisterPage';
import './app.css';

export function App() {
  return (
    <main className="app-shell">
      <section className="hero-card">
        <p className="eyebrow">ECE 493 Demo</p>
        <h1>Optional Player Accounts</h1>
        <p className="hero-copy">
          Register a persistent player account to keep your competitive rating and match history
          attached to a real identity instead of a temporary guest session.
        </p>
        <div className="status-row">
          <span className="status-pill">Frontend Demo</span>
          <span className="status-copy">Proxying `/api` requests to the backend on port 3100.</span>
        </div>
      </section>

      <section className="panel-card">
        <RegisterPage />
      </section>
    </main>
  );
}
