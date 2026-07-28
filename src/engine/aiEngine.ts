import type {
  AIBotProfile,
  AIDartWeights,
  AIDifficulty,
  DartScore,
  DartSection,
  OutMode,
} from '../types/game';
import { getCheckoutSuggestion } from './checkoutHelper';
import { isCheckout, makeDartScore } from './gameEngine';

export type RandomSource = () => number;

export const AI_BOT_PROFILES: Record<AIDifficulty, AIBotProfile> = {
  Easy: {
    difficulty: 'Easy',
    pprMin: 30,
    pprMax: 42,
    dartWeights: {
      miss: 0.18,
      lowSingle: 0.42,
      highSingle: 0.31,
      double: 0.05,
      triple: 0.035,
      bull: 0.005,
    },
    hotVisitChance: 0.004,
    coldVisitChance: 0.14,
    checkoutChances: {
      upTo40: 0.22,
      upTo100: 0.07,
      upTo130: 0.001,
      upTo170: 0.0002,
    },
  },
  Medium: {
    difficulty: 'Medium',
    pprMin: 45,
    pprMax: 60,
    dartWeights: {
      miss: 0.08,
      lowSingle: 0.18,
      highSingle: 0.45,
      double: 0.10,
      triple: 0.17,
      bull: 0.02,
    },
    hotVisitChance: 0.015,
    coldVisitChance: 0.08,
    checkoutChances: {
      upTo40: 0.42,
      upTo100: 0.18,
      upTo130: 0.006,
      upTo170: 0.0015,
    },
  },
  Hard: {
    difficulty: 'Hard',
    pprMin: 65,
    pprMax: 82,
    dartWeights: {
      miss: 0.03,
      lowSingle: 0.08,
      highSingle: 0.44,
      double: 0.12,
      triple: 0.29,
      bull: 0.04,
    },
    hotVisitChance: 0.05,
    coldVisitChance: 0.035,
    checkoutChances: {
      upTo40: 0.68,
      upTo100: 0.40,
      upTo130: 0.025,
      upTo170: 0.008,
    },
  },
  Pro: {
    difficulty: 'Pro',
    pprMin: 85,
    pprMax: 110,
    dartWeights: {
      miss: 0.01,
      lowSingle: 0.02,
      highSingle: 0.29,
      double: 0.13,
      triple: 0.50,
      bull: 0.05,
    },
    hotVisitChance: 0.14,
    coldVisitChance: 0.015,
    checkoutChances: {
      upTo40: 0.88,
      upTo100: 0.65,
      upTo130: 0.08,
      upTo170: 0.03,
    },
  },
};

const HOT_VISIT_WEIGHTS: AIDartWeights = {
  miss: 0.005,
  lowSingle: 0.015,
  highSingle: 0.08,
  double: 0.10,
  triple: 0.75,
  bull: 0.05,
};

const COLD_VISIT_WEIGHTS: AIDartWeights = {
  miss: 0.18,
  lowSingle: 0.45,
  highSingle: 0.25,
  double: 0.06,
  triple: 0.05,
  bull: 0.01,
};

type DartOutcome = keyof AIDartWeights;

/**
 * Simulates one complete AI visit.
 *
 * The RNG is injectable so statistical behavior can be reproduced in tests.
 * Returned darts are always legal board segments.
 */
export function simulateBotTurn(
  profile: AIBotProfile,
  remaining: number,
  outMode: OutMode,
  rng: RandomSource = Math.random,
): DartScore[] {
  const checkoutRoute = getLegalCheckoutRoute(remaining, outMode);

  if (checkoutRoute) {
    const checkoutChance = getCheckoutChance(profile, remaining, outMode);
    if (roll(rng) < checkoutChance) {
      return checkoutRoute;
    }

    // A failed checkout leaves the final target unhit. This prevents an
    // accidental game shot after the configured checkout roll has failed.
    return failedCheckoutVisit(checkoutRoute);
  }

  const visitRoll = roll(rng);
  const weights = visitRoll < profile.hotVisitChance
    ? HOT_VISIT_WEIGHTS
    : visitRoll < profile.hotVisitChance + profile.coldVisitChance
      ? COLD_VISIT_WEIGHTS
      : profile.dartWeights;

  const darts = Array.from(
    { length: 3 },
    () => makeDartScore(simulateScoringDart(profile.difficulty, weights, rng)),
  );

  return preventAccidentalCheckout(darts, remaining, outMode);
}

export function getCheckoutChance(
  profile: AIBotProfile,
  remaining: number,
  outMode: OutMode,
): number {
  const chances = profile.checkoutChances;
  let chance: number;
  let lowerScoreBonus: number;

  if (remaining <= 40) {
    chance = chances.upTo40;
    lowerScoreBonus = (40 - remaining) / 400;
  } else if (remaining <= 100) {
    chance = chances.upTo100;
    lowerScoreBonus = (100 - remaining) / 600;
  } else if (remaining <= 130) {
    chance = chances.upTo130;
    lowerScoreBonus = (130 - remaining) / 600;
  } else {
    chance = chances.upTo170;
    lowerScoreBonus = (170 - remaining) / 800;
  }

  const straightOutMultiplier = outMode === 'StraightOut' ? 1.15 : 1;
  return Math.min(0.98, chance * (1 + lowerScoreBonus) * straightOutMultiplier);
}

function getLegalCheckoutRoute(
  remaining: number,
  outMode: OutMode,
): DartScore[] | null {
  const suggestion = getCheckoutSuggestion(remaining, outMode);
  if (!suggestion || suggestion.route.length > 3) return null;

  const darts: DartScore[] = [];
  for (const segment of suggestion.route) {
    const section = parseSegment(segment);
    if (!section) return null;
    darts.push(makeDartScore(section));
  }

  const total = darts.reduce((sum, dart) => sum + dart.points, 0);
  const lastDart = darts[darts.length - 1]?.section;
  return total === remaining && isCheckout(remaining, total, outMode, lastDart)
    ? darts
    : null;
}

function parseSegment(segment: string): DartSection | null {
  if (segment === 'BULL') return { type: 'InnerBull' };
  if (segment === '25') return { type: 'OuterBull' };

  const match = /^(S|D|T)?(\d{1,2})$/.exec(segment);
  if (!match) return null;

  const value = Number(match[2]);
  if (value < 1 || value > 20) return null;

  if (match[1] === 'D') return { type: 'Double', value };
  if (match[1] === 'T') return { type: 'Triple', value };
  return { type: 'Single', value };
}

function failedCheckoutVisit(route: DartScore[]): DartScore[] {
  const setupDarts = route.slice(0, -1);
  while (setupDarts.length < 3) {
    setupDarts.push(makeDartScore({ type: 'Miss' }));
  }
  return setupDarts;
}

function simulateScoringDart(
  difficulty: AIDifficulty,
  weights: AIDartWeights,
  rng: RandomSource,
): DartSection {
  const outcome = pickWeightedOutcome(weights, rng);

  switch (outcome) {
    case 'miss':
      return { type: 'Miss' };
    case 'lowSingle':
      return { type: 'Single', value: randomInt(1, 10, rng) };
    case 'highSingle':
      return { type: 'Single', value: randomInt(11, 20, rng) };
    case 'double':
      return { type: 'Double', value: randomInt(1, 20, rng) };
    case 'triple':
      return { type: 'Triple', value: randomInt(15, 20, rng) };
    case 'bull': {
      const innerBullChance = difficulty === 'Pro'
        ? 0.40
        : difficulty === 'Hard'
          ? 0.30
          : difficulty === 'Medium'
            ? 0.20
            : 0.10;
      return roll(rng) < innerBullChance
        ? { type: 'InnerBull' }
        : { type: 'OuterBull' };
    }
  }
}

function pickWeightedOutcome(
  weights: AIDartWeights,
  rng: RandomSource,
): DartOutcome {
  const entries = Object.entries(weights) as Array<[DartOutcome, number]>;
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = roll(rng) * totalWeight;

  for (const [outcome, weight] of entries) {
    cursor -= weight;
    if (cursor <= 0) return outcome;
  }

  return 'highSingle';
}

function preventAccidentalCheckout(
  darts: DartScore[],
  remaining: number,
  outMode: OutMode,
): DartScore[] {
  const total = darts.reduce((sum, dart) => sum + dart.points, 0);
  const lastDart = darts[darts.length - 1]?.section;
  if (!isCheckout(remaining, total, outMode, lastDart)) return darts;

  return [
    ...darts.slice(0, -1),
    makeDartScore({ type: 'Miss' }),
  ];
}

function randomInt(min: number, max: number, rng: RandomSource): number {
  return min + Math.floor(roll(rng) * (max - min + 1));
}

function roll(rng: RandomSource): number {
  return Math.min(0.999999999, Math.max(0, rng()));
}
