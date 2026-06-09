import type { ComplianceRisk } from "@/lib/schemas";

export type RiskMatch = { term: string; note: string };

const restrictedTerms = [
  "100% fireproof",
  "FDA approved",
  "medical grade",
  "guaranteed",
  "official",
  "best seller",
  "Amazon's Choice",
  "certified",
  "100% safe",
];

const riskRank: Record<ComplianceRisk, number> = {
  Low: 0,
  Medium: 1,
  High: 2,
};

export function detectRiskyClaims(values: string[]): RiskMatch[] {
  const matches: RiskMatch[] = [];

  for (const value of values) {
    const normalizedValue = value.toLocaleLowerCase();

    for (const term of restrictedTerms) {
      if (normalizedValue.includes(term.toLocaleLowerCase())) {
        matches.push({
          term,
          note: `Potential unsupported claim detected: ${term}.`,
        });
      }
    }
  }

  return matches;
}

export function scoreComplianceRisk(values: string[]): { level: ComplianceRisk; notes: string[] } {
  const matches = detectRiskyClaims(values);

  if (matches.length === 0) {
    return {
      level: "Low",
      notes: ["No obvious high-risk absolute or certification claims detected."],
    };
  }

  return {
    level: "High",
    notes: matches.map((match) => `Remove or verify unsupported claim: ${match.term}.`),
  };
}

export function highestRisk(a: ComplianceRisk, b: ComplianceRisk): ComplianceRisk {
  return riskRank[a] >= riskRank[b] ? a : b;
}
