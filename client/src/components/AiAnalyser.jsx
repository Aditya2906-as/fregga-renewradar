import { useEffect, useState } from 'react';
import api from '../api/axios';

const BADGE = { cancel: 'badge-cancelled', pause: 'badge-paused', review: 'badge-review', keep: 'badge-active' };

export default function AiAnalyser({ version }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);

  // Dashboard bumps `version` after every add/edit/delete/status change
  useEffect(() => { setStale(true); }, [version]);

  const run = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/analysis');
      setReport(data);
      setStale(false);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not analyse right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const score = report?.healthScore;
  const tone = score == null ? '' : score >= 75 ? 'good' : score >= 50 ? 'ok' : 'bad';

  return (
    <section className="card analyser" aria-labelledby="ai-title">
      <div className="analyser-head">
        <div>
          <h2 id="ai-title">✨ AI Analyser</h2>
          <p>Get a health score and advice on what to cancel, pause or keep.</p>
        </div>
        <button className="btn-primary" onClick={run} disabled={loading}>
          {loading ? 'Analysing…' : report ? 'Analyse again' : 'Analyse my subscriptions'}
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && !report && <div className="skeleton" style={{ height: 120 }} />}

      <div aria-live="polite">
        {report && (
          <div className="analyser-result">
            {stale && <p className="notice">Your subscriptions changed since this analysis. Run it again for fresh advice.</p>}
            {report.notice && <p className="notice">{report.notice}</p>}

            <div className="analyser-body">
              {score != null && (
                <div className={`score score-${tone}`}>
                  <div className="score-ring" style={{ '--p': score }}>
                    <div className="score-inner"><strong>{score}</strong><span>/ 100</span></div>
                  </div>
                  <span className="muted">Subscription health</span>
                </div>
              )}
              <div>
                <p className="analyser-summary">{report.summary}</p>
                {report.potentialMonthlySavings > 0 && (
                  <div className="savings">
                    You could save ₹{report.potentialMonthlySavings}/month (about ₹{Math.round(report.potentialMonthlySavings * 12)}/year)
                  </div>
                )}
              </div>
            </div>

            {report.recommendations.length > 0 && (
              <>
                <h3>Recommendations</h3>
                <ul className="row-list">
                  {report.recommendations.map((r) => (
                    <li key={r.name}>
                      <span className="rec-main">
                        <strong>{r.name}</strong>
                        <span className="muted">{r.reason}</span>
                      </span>
                      <span className="rec-side">
                        <span className={`badge ${BADGE[r.action]}`}>{r.action}</span>
                        {r.monthlySaving > 0 && <span className="muted num">₹{r.monthlySaving}/mo</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {report.tips.length > 0 && (
              <>
                <h3>Tips</h3>
                <ul className="tips">{report.tips.map((t) => <li key={t}>{t}</li>)}</ul>
              </>
            )}

            <p className="muted small">
              {report.source === 'ai'
                ? '✨ Written by AI from your subscription data (no personal details are sent). AI can make mistakes, so double-check before cancelling.'
                : '📐 Rule-based analysis. No AI key is configured on the server, or the AI service was unavailable.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}