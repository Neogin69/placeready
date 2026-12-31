import fs from 'node:fs';
import path from 'node:path';
import {
  getBandFromProbability,
  getSkillLabel,
  type FactorContribution,
  type FeatureKey,
  type PredictionInput,
  type PredictionResponse,
  type WhatIfGain,
} from '../src/lib/types';

export interface DatasetRow {
  features: number[];
  placed: number;
}

const FEATURE_KEYS: FeatureKey[] = [
  'tenth',
  'twelfth',
  'cgpa',
  'backlogs',
  'programming',
  'communication',
  'aptitude',
  'internship',
];

const FEATURE_LABELS: Record<FeatureKey, string> = {
  tenth: '10th marks',
  twelfth: '12th / Diploma',
  cgpa: 'CGPA',
  backlogs: 'Active backlogs',
  programming: 'Programming',
  communication: 'Communication',
  aptitude: 'Aptitude',
  internship: 'Internships',
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

function generateSyntheticRows(count = 2000, seed = 20261230): DatasetRow[] {
  const rand = mulberry32(seed);
  const rows: DatasetRow[] = [];

  for (let i = 0; i < count; i++) {
    const tenth = Math.round(clamp(78 + gaussian(rand) * 11, 45, 99) * 10) / 10;
    const twelfth = Math.round(clamp(tenth * 0.55 + 34 + gaussian(rand) * 9, 45, 99) * 10) / 10;
    const cgpa = Math.round(clamp(7.35 + (twelfth - 75) * 0.032 + gaussian(rand) * 0.95, 4.5, 9.9) * 100) / 100;

    const backlogProb = cgpa < 6.5 ? 0.52 : cgpa < 7.5 ? 0.24 : 0.07;
    let backlogs = 0;
    if (rand() < backlogProb) {
      backlogs = Math.min(6, 1 + Math.floor(rand() * (cgpa < 6.5 ? 4 : 2)));
    }

    const progBase = 2.0 + (cgpa - 7.3) * 0.45 + gaussian(rand) * 0.8;
    const programming = Math.round(clamp(progBase, 1, 4));
    const commBase = 2.3 + gaussian(rand) * 0.9;
    const communication = Math.round(clamp(commBase, 1, 4));
    const aptBase = 2.2 + (cgpa - 7.3) * 0.35 + gaussian(rand) * 0.85;
    const aptitude = Math.round(clamp(aptBase, 1, 4));

    const internScore = (programming - 2) * 0.32 + (cgpa - 7.2) * 0.22 + gaussian(rand) * 0.7;
    const internship =
      internScore > 1.05 ? 3 : internScore > 0.35 ? 2 : internScore > -0.25 ? 1 : 0;

    // Realistic latent log-odds for Indian campus placements (~50% base rate)
    const z =
      -2.35 +
      0.015 * (tenth - 70) +
      0.018 * (twelfth - 70) +
      0.72 * (cgpa - 6.8) -
      0.85 * backlogs +
      0.88 * (programming - 1.5) +
      0.56 * (communication - 1.5) +
      0.52 * (aptitude - 1.5) +
      0.68 * internship +
      gaussian(rand) * 0.85;

    const placed = rand() < sigmoid(z) ? 1 : 0;
    rows.push({
      features: [tenth, twelfth, cgpa, backlogs, programming, communication, aptitude, internship],
      placed,
    });
  }

  return rows;
}

function loadDatasetFromCsv(csvPath: string): DatasetRow[] | null {
  try {
    if (!fs.existsSync(csvPath)) return null;
    const content = fs.readFileSync(csvPath, 'utf-8');
    const lines = content
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 25) return null;

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const required = [...FEATURE_KEYS, 'placed'];
    const indices = required.map((name) => headers.indexOf(name));
    if (indices.some((idx) => idx === -1)) return null;

    const rows: DatasetRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => Number(c.trim()));
      if (cols.some((n) => !Number.isFinite(n))) continue;
      const features = indices.slice(0, 8).map((idx) => cols[idx]);
      const placed = cols[indices[8]] >= 0.5 ? 1 : 0;
      rows.push({ features, placed });
    }
    return rows.length >= 25 ? rows : null;
  } catch {
    return null;
  }
}

export class PlacementLogisticModel {
  private weights: number[] = new Array(8).fill(0);
  private bias = 0;
  private means: number[] = new Array(8).fill(0);
  private stds: number[] = new Array(8).fill(1);
  public isDemo = true;
  public metrics = {
    accuracy: 0,
    precision: 0,
    recall: 0,
    sampleSize: 0,
  };

  constructor(csvPath: string = path.resolve(process.cwd(), 'data', 'placements.csv')) {
    const csvRows = loadDatasetFromCsv(csvPath);
    let rows: DatasetRow[];
    if (csvRows) {
      rows = csvRows;
      this.isDemo = false;
    } else {
      rows = generateSyntheticRows(2000, 20261230);
      this.isDemo = true;
    }
    this.train(rows);
  }

  private train(rows: DatasetRow[]): void {
    const n = rows.length;
    const d = FEATURE_KEYS.length;

    // Deterministic Fisher-Yates shuffle for reproducible 80/20 split
    const rand = mulberry32(133742);
    const shuffled = [...rows];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const splitIdx = Math.floor(n * 0.8);
    const trainSet = shuffled.slice(0, splitIdx);
    const testSet = shuffled.slice(splitIdx);

    // Compute standardisation stats strictly on train split
    this.means = new Array(d).fill(0);
    for (const row of trainSet) {
      for (let j = 0; j < d; j++) this.means[j] += row.features[j];
    }
    for (let j = 0; j < d; j++) this.means[j] /= trainSet.length;

    this.stds = new Array(d).fill(0);
    for (const row of trainSet) {
      for (let j = 0; j < d; j++) {
        const diff = row.features[j] - this.means[j];
        this.stds[j] += diff * diff;
      }
    }
    for (let j = 0; j < d; j++) {
      this.stds[j] = Math.sqrt(this.stds[j] / trainSet.length) || 1;
    }

    const standardize = (feats: number[]) =>
      feats.map((v, j) => (v - this.means[j]) / this.stds[j]);

    const xTrain = trainSet.map((r) => standardize(r.features));
    const yTrain = trainSet.map((r) => r.placed);

    // Batch gradient descent with light L2 regularization
    this.weights = new Array(d).fill(0);
    this.bias = 0;
    const lr = 0.25;
    const lambda = 0.02;
    const epochs = 450;

    for (let e = 0; e < epochs; e++) {
      const gradW = new Array(d).fill(0);
      let gradB = 0;

      for (let i = 0; i < xTrain.length; i++) {
        let z = this.bias;
        for (let j = 0; j < d; j++) z += this.weights[j] * xTrain[i][j];
        const err = sigmoid(z) - yTrain[i];
        gradB += err;
        for (let j = 0; j < d; j++) gradW[j] += err * xTrain[i][j];
      }

      const m = xTrain.length;
      this.bias -= lr * (gradB / m);
      for (let j = 0; j < d; j++) {
        this.weights[j] -= lr * (gradW[j] / m + (lambda / m) * this.weights[j]);
      }
    }

    // Evaluate on held-out 20% test split
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    for (const row of testSet) {
      const p = this.rawProbFromFeatures(row.features);
      const pred = p >= 0.5 ? 1 : 0;
      if (pred === 1 && row.placed === 1) tp++;
      else if (pred === 1 && row.placed === 0) fp++;
      else if (pred === 0 && row.placed === 0) tn++;
      else fn++;
    }

    const accuracy = (tp + tn) / Math.max(1, testSet.length);
    const precision = tp / Math.max(1, tp + fp);
    const recall = tp / Math.max(1, tp + fn);

    this.metrics = {
      accuracy: Math.round(accuracy * 1000) / 10,
      precision: Math.round(precision * 1000) / 10,
      recall: Math.round(recall * 1000) / 10,
      sampleSize: n,
    };
  }

  private toVector(input: PredictionInput): number[] {
    return [
      input.tenth,
      input.twelfth,
      input.cgpa,
      input.backlogs,
      input.programming,
      input.communication,
      input.aptitude,
      input.internship,
    ];
  }

  private rawProbFromFeatures(features: number[]): number {
    let z = this.bias;
    for (let j = 0; j < features.length; j++) {
      const standardized = (features[j] - this.means[j]) / this.stds[j];
      z += this.weights[j] * standardized;
    }
    return sigmoid(z);
  }

  private clampedPercent(rawProb: number): number {
    return Math.round(clamp(rawProb * 100, 5, 95));
  }

  private formatValueLabel(key: FeatureKey, input: PredictionInput): string {
    switch (key) {
      case 'tenth':
        return `${input.tenth}%`;
      case 'twelfth':
        return `${input.twelfth}%`;
      case 'cgpa':
        return `${input.cgpa.toFixed(2)} / 10`;
      case 'backlogs':
        return input.backlogs === 0 ? 'None' : `${input.backlogs} active`;
      case 'programming':
        return getSkillLabel('programming', input.programming);
      case 'communication':
        return getSkillLabel('communication', input.communication);
      case 'aptitude':
        return getSkillLabel('aptitude', input.aptitude);
      case 'internship':
        return getSkillLabel('internship', input.internship);
    }
  }

  public predict(input: PredictionInput): PredictionResponse {
    const feats = this.toVector(input);
    const rawProb = this.rawProbFromFeatures(feats);
    const probability = this.clampedPercent(rawProb);
    const derivative = Math.max(0.05, rawProb * (1 - rawProb));

    const factors: FactorContribution[] = FEATURE_KEYS.map((key, j) => {
      const standardized = (feats[j] - this.means[j]) / this.stds[j];
      const contribution = this.weights[j] * standardized;
      const impactPoints = Math.round(contribution * derivative * 100 * 10) / 10;
      const direction: FactorContribution['direction'] =
        contribution > 0.08 ? 'helping' : contribution < -0.08 ? 'hurting' : 'neutral';

      return {
        key,
        label: FEATURE_LABELS[key],
        valueLabel: this.formatValueLabel(key, input),
        contribution: Math.round(contribution * 1000) / 1000,
        impactPoints,
        direction,
        changeable: key !== 'tenth' && key !== 'twelfth',
      };
    }).sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

    // What-if gains: improve ONLY changeable factors by one step.
    // NEVER suggest changing 10th or 12th marks. Show ONLY strictly positive gains.
    const candidates: Array<{
      key: Exclude<FeatureKey, 'tenth' | 'twelfth'>;
      next: PredictionInput | null;
      fromLabel: string;
      toLabel: string;
    }> = [
      {
        key: 'cgpa',
        next: input.cgpa < 10 ? { ...input, cgpa: Math.min(10, Math.round((input.cgpa + 0.5) * 100) / 100) } : null,
        fromLabel: input.cgpa.toFixed(1),
        toLabel: Math.min(10, input.cgpa + 0.5).toFixed(1),
      },
      {
        key: 'backlogs',
        next: input.backlogs > 0 ? { ...input, backlogs: Math.max(0, input.backlogs - 1) } : null,
        fromLabel: `${input.backlogs}`,
        toLabel: `${Math.max(0, input.backlogs - 1)}`,
      },
      {
        key: 'programming',
        next: input.programming < 4 ? { ...input, programming: input.programming + 1 } : null,
        fromLabel: getSkillLabel('programming', input.programming),
        toLabel: getSkillLabel('programming', Math.min(4, input.programming + 1)),
      },
      {
        key: 'communication',
        next: input.communication < 4 ? { ...input, communication: input.communication + 1 } : null,
        fromLabel: getSkillLabel('communication', input.communication),
        toLabel: getSkillLabel('communication', Math.min(4, input.communication + 1)),
      },
      {
        key: 'aptitude',
        next: input.aptitude < 4 ? { ...input, aptitude: input.aptitude + 1 } : null,
        fromLabel: getSkillLabel('aptitude', input.aptitude),
        toLabel: getSkillLabel('aptitude', Math.min(4, input.aptitude + 1)),
      },
      {
        key: 'internship',
        next: input.internship < 3 ? { ...input, internship: input.internship + 1 } : null,
        fromLabel: getSkillLabel('internship', input.internship),
        toLabel: getSkillLabel('internship', Math.min(3, input.internship + 1)),
      },
    ];

    const whatIfs: WhatIfGain[] = [];
    for (const c of candidates) {
      if (!c.next) continue;
      const newRaw = this.rawProbFromFeatures(this.toVector(c.next));
      const newClamped = this.clampedPercent(newRaw);
      const gain = Math.round((newRaw - rawProb) * 1000) / 10;
      if (gain >= 0.2) {
        whatIfs.push({
          key: c.key,
          label: FEATURE_LABELS[c.key],
          fromLabel: c.fromLabel,
          toLabel: c.toLabel,
          newProbability: newClamped,
          gain,
        });
      }
    }

    whatIfs.sort((a, b) => b.gain - a.gain);

    return {
      probability,
      rawProbability: Math.round(clamp(rawProb * 100, 5, 95)),
      band: getBandFromProbability(probability),
      isDemo: this.isDemo,
      factors,
      whatIfs,
      modelMetrics: { ...this.metrics },
    };
  }
}
