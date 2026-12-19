import type { DonationState } from './lib/donations';
import './ImpactDashboard.css';

export default function ImpactDashboard({
  state
}: {
  state: DonationState;
}) {
  const total = state.receipts.reduce((sum, r) => sum + r.amount, 0);

  const funded = state.campaigns.filter(
    c => c.verified && c.raised >= c.goal
  ).length;

  const active = state.pledges.filter(
    p => p.status === 'active'
  );

  const monthly = active.reduce((sum, p) => sum + p.amount, 0);

  const metrics = [
    ['RM ' + total, 'Simulated donations'],
    [state.receipts.length, 'Donation receipts'],
    [funded, 'Fully funded campaigns'],
    [active.length, 'Active monthly sponsorships'],
    ['RM ' + monthly, 'Active monthly pledges'],
    [state.pledges.filter(p => p.status === 'completed').length,
      'Completed sponsorships']
  ];

  return (
    <main className="impact-dashboard">

      <section className="impact-hero">
        <h1>Impact and AI performance</h1>
        <p>Track fundraising activity, model validation and deployment efficiency.</p>
      </section>

      <h2>Fundraising activity</h2>
      <p className="impact-note">
        Local demonstration statistics. Fully funded campaigns include
        pre-existing demo funding. All donations are simulated.
      </p>

      <div className="impact-grid">
        {metrics.map(([value, label]) => (
          <article className="impact-card" key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </article>
        ))}
      </div>

      <h2>Historical model evaluation</h2>

      <div className="impact-grid">
        <article className="impact-card">
          <strong>14,993</strong>
          <span>Historical animal profiles</span>
        </article>

        <article className="impact-card">
          <strong>0.7383</strong>
          <span>ROC-AUC</span>
        </article>

        <article className="impact-card">
          <strong>0.5209</strong>
          <span>Average precision</span>
        </article>

        <article className="impact-card">
          <strong>1.74x</strong>
          <span>Detection lift over random selection</span>
        </article>
      </div>

      <section className="impact-panel">
        <h2>Identifying prolonged adoption risk</h2>

        <p>
          Of 1,431 selected profiles, the chart shows how many remained unadopted after 100 days using
          within-rescuer adoption-risk rankings.
        </p>

        <div className="impact-bar-label">Random selection — expected 275</div>
        <div className="impact-track">
          <div style={{ width: '19.2%' }} />
        </div>

        <div className="impact-bar-label">AI selection — 477 identified</div>
        <div className="impact-track">
          <div style={{ width: '33.3%' }} />
        </div>

        <p className="impact-note">
          These results use grouped cross-validation on historical adoption
          outcomes. Actual fundraising impact requires prospective evaluation.
        </p>
      </section>

      <h2>Deployment efficiency</h2>

      <div className="impact-grid">
        <article className="impact-card">
          <strong>~2.1 MiB</strong>
          <span>ONNX model size</span>
        </article>

        <article className="impact-card">
          <strong>~1 ms</strong>
          <span>Average inference time after model loading</span>
        </article>

        <article className="impact-card">
          <strong>7/7</strong>
          <span>Browser model validation tests</span>
        </article>

        <article className="impact-card">
          <strong>$0</strong>
          <span>Model inference API cost</span>
        </article>
      </div>

    </main>
  );
}


