import { createRiskPredictor } from '../ml/riskModel';
import type { PetProfile } from '../ml/riskModel';

export type Animal = 'Dog' | 'Cat';
export type Preference = Animal | 'Any';
export type Mode = 'priority' | 'complete_goal';

export interface Campaign {
  id: string;
  name: string;
  animal: Animal;
  goal: number;
  raised: number;
  verified: boolean;
  risk: number;
  careNeed?: string;
}

export interface Recommendation extends Campaign {
  fundingGap: number;
  priorityScore: number;
  canCompleteGoal: boolean;
  suggestedDonation: number;
}

const demoCampaigns = [
  { id: '1', name: 'Buddy', animal: 'Dog', goal: 200, raised: 50, verified: true },
  { id: '2', name: 'Luna', animal: 'Cat', goal: 150, raised: 100, verified: true },
  { id: '3', name: 'Max', animal: 'Dog', goal: 300, raised: 40, verified: true },
  { id: '4', name: 'Milo', animal: 'Cat', goal: 100, raised: 75, verified: true },
  { id: '5', name: 'Bella', animal: 'Dog', goal: 200, raised: 200, verified: true },
  { id: '6', name: 'Coco', animal: 'Dog', goal: 250, raised: 20, verified: false }
] satisfies Omit<Campaign, 'risk'>[];

export async function loadCampaigns(): Promise<Campaign[]> {
  const response = await fetch(
    `${import.meta.env.BASE_URL}models/furbridge_test_cases.json`
  );

  if (!response.ok) {
    throw new Error('Unable to load demo profiles');
  }

  const data: { profiles: PetProfile[] } =
    await response.json();

  const predictRisk = await createRiskPredictor();

  const campaigns: Campaign[] = [];

  for (let i = 0; i < demoCampaigns.length; i++) {
    const risk = await predictRisk(data.profiles[i]);

    campaigns.push({
      ...demoCampaigns[i],
      risk
    });
  }

  return campaigns;
}

export function recommendCampaigns(
  campaigns: Campaign[],
  preference: Preference,
  budget: number,
  mode: Mode
): Recommendation[] {
  if (!Number.isFinite(budget) || budget <= 0) {
    throw new Error('Invalid donation budget');
  }

  return campaigns
    .filter(campaign =>
      campaign.verified &&
      campaign.goal > 0 &&
      campaign.raised >= 0 &&
      campaign.raised < campaign.goal &&
      (preference === 'Any' || campaign.animal === preference)
    )
    .map(campaign => {
      const fundingGap = campaign.goal - campaign.raised;

      const priorityScore =
        0.6 * campaign.risk +
        0.4 * (fundingGap / campaign.goal);

      return {
        ...campaign,
        fundingGap,
        priorityScore,
        canCompleteGoal: budget >= fundingGap,
        suggestedDonation: Math.min(budget, fundingGap)
      };
    })
    .sort((a, b) => {
      if (mode === 'complete_goal') {
        const completionDifference =
          Number(b.canCompleteGoal) - Number(a.canCompleteGoal);

        if (completionDifference !== 0) {
          return completionDifference;
        }
      }

      return b.priorityScore - a.priorityScore;
    });
}
