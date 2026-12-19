import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createRiskPredictor } from './ml/riskModel';
import type { PetProfile } from './ml/riskModel';

import type { Campaign } from './lib/campaigns';

interface Props {
  campaigns: Campaign[];
  onCreate: (campaign: Campaign) => void;
  onApprove: (campaignId: string) => void;
}

interface Schema {
  categorical_features: string[];
  categories: string[][];
  numerical_features: string[];
}

const yesNo = {
  '1': 'Yes',
  '2': 'No',
  '3': 'Unknown'
};

const valueLabels: Record<string, Record<string, string>> = {
  Type: { '1': 'Dog', '2': 'Cat' },
  Gender: { '1': 'Male', '2': 'Female', '3': 'Mixed' },
  Health: {
    '0': 'Unspecified',
    '1': 'Healthy',
    '2': 'Minor injury',
    '3': 'Serious injury'
  },
  MaturitySize: {
    '0': 'Unknown',
    '1': 'Small',
    '2': 'Medium',
    '3': 'Large',
    '4': 'Extra large'
  },
  FurLength: {
    '0': 'Unknown',
    '1': 'Short',
    '2': 'Medium',
    '3': 'Long'
  },
  Vaccinated: yesNo,
  Dewormed: yesNo,
  Sterilized: yesNo
};

const fieldLabels: Record<string, string> = {
  Type: 'Animal type',
  Age: 'Age (months)',
  Quantity: 'Number of animals',
  Breed1: 'Primary breed code',
  Breed2: 'Secondary breed code',
  Color1: 'Primary color code',
  Color2: 'Secondary color code',
  Color3: 'Third color code',
  MaturitySize: 'Size at maturity',
  FurLength: 'Fur length',
  Sterilized: 'Spayed or neutered',
  State: 'Region code'
};

const MODEL_DIR = `${import.meta.env.BASE_URL}models/`;

export default function RescuerWorkbench({
  campaigns, onCreate, onApprove
}: Props) {
  const [campaignName, setCampaignName] = useState('');
  const [careNeed, setCareNeed] = useState('');
  const [fundingGoal, setFundingGoal] = useState('200');
  const [schema, setSchema] = useState<Schema | null>(null);
  const [templates, setTemplates] = useState<PetProfile[]>([]);
  const [profile, setProfile] = useState<PetProfile>({});
  const [result, setResult] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const predictor = useRef<
    Awaited<ReturnType<typeof createRiskPredictor>> | null
  >(null);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const responses = await Promise.all([
          fetch(`${MODEL_DIR}furbridge_schema.json`),
          fetch(`${MODEL_DIR}furbridge_test_cases.json`)
        ]);

        if (responses.some(response => !response.ok)) {
          throw new Error('Unable to load profile editor');
        }

        const schemaData = await responses[0].json();
        const fixtureData = await responses[1].json();

        if (!active) return;

        setSchema(schemaData);
        setTemplates(fixtureData.profiles.slice(0, 6));
        setProfile({ ...fixtureData.profiles[0] });
      } catch (err) {
        if (active) setError(String(err));
      }
    }

    void initialize();

    return () => { active = false; };
  }, []);

  function updateField(field: string, value: string) {
    setResult(null);

    if (field === 'Type') {
      const template = templates.find(
        item => String(item.Type) === value
      );

      if (template) {
        setProfile({ ...template });
        return;
      }
    }

    setProfile(previous => ({
      ...previous,
      [field]: value
    }));
  }

  function createCampaign(event: FormEvent) {
    event.preventDefault();

    const goal = Number(fundingGoal);

    if (
      result === null ||
      !campaignName.trim() ||
      !careNeed.trim() ||
      !Number.isFinite(goal) ||
      goal <= 0
    ) {
      setError('Complete the campaign information');
      return;
    }

    onCreate({
      id: crypto.randomUUID(),
      name: campaignName.trim(),
      animal: String(profile.Type) === '1' ? 'Dog' : 'Cat',
      goal,
      raised: 0,
      verified: false,
      risk: result,
      careNeed: careNeed.trim()
    });

    setCampaignName('');
    setCareNeed('');
    setError('');
  }

  async function calculateRisk(event: FormEvent) {
    event.preventDefault();

    setRunning(true);
    setError('');
    setResult(null);

    try {
      predictor.current ??= await createRiskPredictor();

      const risk = await predictor.current(profile);

      if (!Number.isFinite(risk) || risk < 0 || risk > 1) {
        throw new Error('Invalid model prediction');
      }

      setResult(risk);
    } catch (err) {
      setError(String(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <main>
      <section className="selection">
        <h1>Rescuer workspace</h1>

        <p>Estimate prolonged adoption risk for an editable pet profile.</p>

        <p className="demo-notice">
          Synthetic starting profile. All predictions run locally.
        </p>

        {error && <p className="error">{error}</p>}

        {schema && (
          <form onSubmit={calculateRisk}>
            <fieldset disabled={running} className="profile-grid">

              {schema.categorical_features.map((field, index) => (
                <label key={field}>
                  {fieldLabels[field] ?? field}

                  <select
                    name={field} value={String(profile[field] ?? '')}
                    onChange={event => updateField(field, event.target.value)}
                    required
                  >
                    {schema.categories[index].map(value => (
                      <option key={value} value={value}>
                        {valueLabels[field]?.[value] ?? value}
                      </option>
                    ))}
                  </select>
                </label>
              ))}

              {schema.numerical_features.map(field => (
                <label key={field}>
                  {fieldLabels[field] ?? field}

                  <input
                    type="number"
                    min={field === 'Quantity' ? 1 : 0}
                    step={1}
                    name={field} value={profile[field] ?? ''}
                    onChange={event => updateField(field, event.target.value)}
                    required
                  />
                </label>
              ))}

            </fieldset>

            <button className="active" disabled={running}>
              {running ? 'Analyzing...' : 'Estimate adoption risk'}
            </button>
          </form>
        )}

        {result !== null && (
          <section className="risk-report" aria-live="polite">
            <h2>AI prediction</h2>

            <strong>{(result * 100).toFixed(1)}%</strong>

            <p>
              Estimated probability of remaining unadopted
              after 100 days.
            </p>

            <p>
              Based on historical adoption patterns.
              Use alongside verified care needs and rescuer judgment.
            </p>
          </section>
        )}
        {result !== null && (
          <section className="selection">
            <h2>Create demo funding campaign</h2>

            <form onSubmit={createCampaign}>
              <div className="profile-grid">
                <label>
                  Animal name
                  <input
                    name="campaignName" value={campaignName}
                    onChange={e => setCampaignName(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Care requirement
                  <input
                    name="careNeed" value={careNeed}
                    onChange={e => setCareNeed(e.target.value)}
                    required
                  />
                </label>

                <label>
                  Funding goal (RM)
                  <input
                    type="number"
                    min={1}
                    step={1}
                    name="fundingGoal" value={fundingGoal}
                    onChange={e => setFundingGoal(e.target.value)}
                    required
                  />
                </label>
              </div>

              <button className="active">
                Submit for demo review
              </button>
            </form>
          </section>
        )}

        <section className="selection">
          <h2>Campaign review queue</h2>

          <p>Approval is simulated for the hackathon demo.</p>

          {campaigns.filter(c => !c.verified).map(campaign => (
            <article className="selection" key={campaign.id}>
              <h3>{campaign.name}</h3>

              <p>
                {campaign.careNeed ?? 'Animal care'} - RM {campaign.goal}
              </p>

              <button
                onClick={() => onApprove(campaign.id)}
              >
                Simulate approval
              </button>
            </article>
          ))}

          {campaigns.every(c => c.verified) && (
            <p>No campaigns awaiting review.</p>
          )}
        </section>
      </section>
    </main>
  );
}


