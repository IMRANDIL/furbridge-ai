import { useEffect, useState, useReducer } from 'react';
import {
  loadCampaigns,
  recommendCampaigns
} from './lib/campaigns';

import type {
  Campaign,
  Preference,
  Mode
} from './lib/campaigns';

import {
    donationReducer,
    initialDonationState
  } from './lib/donations';
  import type { Checkout } from './lib/donations';
  import ModelValidation from './ModelValidation';
import RescuerWorkbench from './RescuerWorkbench';
import ImpactDashboard from './ImpactDashboard';
import {
    restoreDemoState,
    saveDemoState
  } from './lib/demoStorage';

  import './App.css';

const photoById: Record<string, string> = {
    '1': 'buddy.jpg',
    '2': 'luna.jpg',
    '3': 'max.jpg',
    '4': 'milo.jpg'
  };

  let campaignRequest: Promise<Campaign[]> | undefined;

function getCampaigns() {
  campaignRequest ??= loadCampaigns().catch(error => {
    campaignRequest = undefined;
    throw error;
  });

  return campaignRequest;
}

function App() {
  const [donations, dispatch] = useReducer(
    donationReducer, initialDonationState, restoreDemoState
  );

  const campaigns = donations.campaigns;

  useEffect(() => {
    saveDemoState(donations);
  }, [donations]);
  const [preference, setPreference] = useState<Preference>('Any');
  const [budget, setBudget] = useState(50);
  const [mode, setMode] = useState<Mode>('priority');
  const [view, setView] = useState<'donor' | 'validation' | 'rescuer' | 'impact'>('donor');
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    getCampaigns()
      .then(data => {
        if (active) dispatch({ type: 'load', campaigns: data });
      })
      .catch(err => {
        if (active) setError(String(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const recommendations = recommendCampaigns(
    campaigns, preference, budget, mode
  );

  const selected = campaigns.find(
    campaign => campaign.id === checkout?.campaignId
  );

  return (
    <div className="site">
      <header className="navbar">
        <a className="brand" href="./">
          FurBridge<span> AI</span>
        </a>

        <nav>
          <button onClick={() => {
    setCheckout(null);

    getCampaigns()
      .then(campaigns => dispatch({ type: 'reset', campaigns }))
      .catch(err => setError(String(err)));
  }}>
    Reset demo
  </button>

  <button onClick={() => setView('donor')}>
            Explore campaigns
          </button>

          <button onClick={() => setView('rescuer')}>
    Rescuer workspace
  </button>

  <button onClick={() => setView('impact')}>Impact dashboard</button>
        <button onClick={() => setView('validation')}>
            ML validation
          </button>
        </nav>
      </header>

      {view === 'validation' ? (
        <ModelValidation />
  ) : view === 'impact' ? (
        <ImpactDashboard state={donations} />
      ) : view === 'rescuer' ? (
    <RescuerWorkbench
    campaigns={campaigns}
    onCreate={campaign => dispatch({ type: 'create', campaign })}
    onApprove={campaignId => dispatch({ type: 'approve', campaignId })}
  />
  ) : (
        <main>
          <div className="demo-notice">
            Demonstration mode — fictional campaigns and illustrative photographs
          </div>

          <section className="hero">
            <div>
              <p className="eyebrow">Animal welfare, powered by AI</p>
              <h1>Give hope.<br />Fund a second chance.</h1>
              <p>
                Discover animals who could benefit from additional
                care funding, with recommendations tailored to you.
              </p>
            </div>

            <div className="hero-note">
              <strong>Small gifts make a difference.</strong>
              <p>Choose a campaign and support its care goal.</p>
            </div>
          </section>

          <section className="filters">
            <div>
              <span className="filter-label" id="animal-preference">Animal preference</span><div className="options" role="group" aria-labelledby="animal-preference">
                {(['Any', 'Dog', 'Cat'] as Preference[]).map(value => (
                  <button
                    key={value}
                    aria-pressed={preference === value}
                    className={preference === value ? 'active' : ''}
                    onClick={() => setPreference(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="filter-label" id="donation-budget">Donation budget</span><div className="options" role="group" aria-labelledby="donation-budget">
                {[10, 25, 50, 100].map(value => (
                  <button
                    key={value}
                    aria-pressed={budget === value}
                    className={budget === value ? 'active' : ''}
                    onClick={() => setBudget(value)}
                  >
                    RM {value}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="giving-preference">Giving preference</label>
              <select id="giving-preference" name="giving-preference" value={mode}
                onChange={event => setMode(event.target.value as Mode)}
              >
                <option value="priority">Prioritize ongoing care</option>
                <option value="complete_goal">Complete a funding goal</option>
              </select>
            </div>
          </section>

          <section className="campaign-section">
            <h2>Recommended campaigns</h2>

            {loading && <p>Analyzing rescue profiles...</p>}
            {error && <p className="error">{error}</p>}

            {!loading && !error && recommendations.length === 0 && (
              <p>No matching campaigns found.</p>
            )}

            <div className="campaign-grid">
              {recommendations.map(campaign => (
                <article className="campaign" key={campaign.id}>
    {photoById[campaign.id] ? (
      <img
        className="pet-photo"
        src={import.meta.env.BASE_URL + 'pets/' + photoById[campaign.id]}
        alt={'Illustrative photograph of a ' + campaign.animal.toLowerCase()}
        loading="lazy"
      />
    ) : (
      <div className="pet-placeholder">
        Photo not supplied
      </div>
    )}
                  <div className="animal-label">
                    {campaign.animal}
                  </div>

                  <h3>{campaign.name}</h3>
                  <p>{campaign.careNeed ?? 'Animal care sponsorship'}</p>

                  <progress
                    value={campaign.raised}
                    max={campaign.goal}
                  />

                  <div className="funding">
                    <span>RM {campaign.raised} raised</span>
                    <span>RM {campaign.goal} goal</span>
                  </div>

                  <h4>RM {campaign.fundingGap} remaining</h4>

    <details className="recommendation-reason">
      <summary>Why recommended?</summary>

      <p>
        Our ranking combines estimated prolonged adoption
        risk with the remaining share of the care funding goal.
      </p>

      <p>
        Outstanding funding: {
          ((campaign.fundingGap / campaign.goal) * 100).toFixed(0)
        }%.
      </p>

      {mode === 'complete_goal' && campaign.canCompleteGoal && (
        <p>Your selected budget can fully cover this funding gap.</p>
      )}

      <small>
        Campaign approval is simulated for this demonstration.
      </small>
    </details>

                  {campaign.canCompleteGoal && (
                    <p className="completion">
                      Your budget can complete this goal.
                    </p>
                  )}

                  <button
                    className="primary"
                    onClick={() => setCheckout({
    id: crypto.randomUUID(),
    campaignId: campaign.id,
    amount: campaign.suggestedDonation
  })}
                  >
                    Sponsor for RM {campaign.suggestedDonation}
                  </button>
                </article>
              ))}
            </div>

            {selected && checkout && (
  <section className="selection">
    <h3>Confirm demo sponsorship</h3>

    <p>
      Support {selected.name} with RM {checkout.amount}.
    </p>

    <p>This is a simulated payment. No real money will be collected.</p>

    <div className="options">
      <button
        className="active"
        onClick={() => {
          dispatch({
            type: 'donate',
            checkout,
            completedAt: new Date().toISOString()
          });
          setCheckout(null);
        }}
      >
        Confirm simulated donation
      </button>

      <button onClick={() => {
    dispatch({ type: 'pledge', checkout });
    setCheckout(null);
  }}>
    Set up simulated monthly sponsorship
  </button>

  <button onClick={() => setCheckout(null)}>
        Cancel
      </button>
    </div>
  </section>
)}

{donations.error && (
  <p className="error">{donations.error}</p>
)}

{donations.pledges.length > 0 && (
    <section className="selection">
      <h2>Monthly sponsorships</h2>

      <p>
        Simulated pledges only. No automatic or real payments.
      </p>

      {donations.pledges.map(pledge => (
        <article className="selection" key={pledge.id}>
          <h3>
            {campaigns.find(c => c.id === pledge.campaignId)?.name}
          </h3>

          <p>RM {pledge.amount} / month - {pledge.status}</p>
          <p>Simulated contributions: {pledge.cycles}</p>

          {pledge.status === 'active' && (
            <div className="options">
              <button
                className="active"
                onClick={() => dispatch({
                  type: 'simulate_month',
                  pledgeId: pledge.id,
                  completedAt: new Date().toISOString()
                })}
              >
                Simulate next monthly contribution
              </button>

              <button onClick={() => dispatch({
                type: 'pause',
                pledgeId: pledge.id
              })}>
                Pause sponsorship
              </button>
            </div>
          )}
        </article>
      ))}
    </section>
  )}

  {donations.receipts.length > 0 && (
  <section className="selection" aria-live="polite">
    <h3>Demo donation receipts</h3>

    <p>
      Total simulated contributions: RM{' '}
      {donations.receipts.reduce((sum, receipt) => sum + receipt.amount, 0)}
    </p>

    {donations.receipts.map(receipt => (
      <p key={receipt.id}>
        {receipt.pet} - RM {receipt.amount} - Simulated
      </p>
    ))}

    <p>Simulated campaign history is stored locally in this browser.</p>
  </section>
)}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;


