import { BUSINESS_GROUP_MIX, DEFAULT_GROUP_MIX, FAMILY_GROUP_MIX, type GroupMix } from "./plane";
import type { RunOptions } from "./run";

/** The settings a scenario may change. Everything else about a run stays as the 2013 model had it. */
export type ScenarioOptions = Pick<RunOptions, "groupMix" | "bags" | "noBagsFirst">;

/** Share of travel parties that are one person, as a whole percent. A mix counts parties out of 1000. */
function soloPercent(mix: GroupMix): number {
  return Math.round((mix[0] ?? 0) / 10);
}

/**
 * The 2013 report's baseline and its four sensitivity tests (section 4.3.3). Each is a variant the original
 * Java ran, and the parity tests check the port against it.
 */
export const SCENARIOS = [
  {
    id: "typical",
    label: "Typical flight",
    detail: `The 2013 baseline: ${soloPercent(DEFAULT_GROUP_MIX)}% of travel parties are one person.`,
    options: {},
  },
  {
    id: "business",
    label: "Mostly business travelers",
    detail: `${soloPercent(BUSINESS_GROUP_MIX)}% of travel parties are one person.`,
    options: { groupMix: BUSINESS_GROUP_MIX },
  },
  {
    id: "family",
    label: "Mostly families",
    detail: `Only ${soloPercent(FAMILY_GROUP_MIX)}% of travel parties are one person. The rest are groups of two to six who sit and board together.`,
    options: { groupMix: FAMILY_GROUP_MIX },
  },
  {
    id: "no-bags",
    label: "No carry-on bags",
    detail: "Nobody stops in the aisle to stow a bag.",
    options: { bags: false },
  },
  {
    id: "no-bags-first",
    label: "Bag-free passengers board first",
    detail: "Passengers without a carry-on board ahead of everyone who has one.",
    options: { noBagsFirst: true },
  },
] as const satisfies readonly { id: string; label: string; detail: string; options: ScenarioOptions }[];

export type Scenario = (typeof SCENARIOS)[number];
export type ScenarioId = Scenario["id"];

/** The scenario every other one is measured against, and the only one the 2013 site runs. */
export const TYPICAL_SCENARIO: Scenario = SCENARIOS[0];

export function findScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
