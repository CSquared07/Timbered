import type { ProjectDetail } from "./types";
import { matchProject, type Match, type WorkshopItem } from "./workshop";

export type Prefs = { budget: number | null; skill: number; hours: number | null; q: string };
export type Parts = { materials: number; tools: number; budget: number; skill: number; time: number; prefs: number };
export type Ranked = { p: ProjectDetail; m: Match; parts: Parts; max: number; score: number; reasons: string[]; blocked: boolean };

// Published weights: materials 35, tools 25, budget 15, skill 10, time 10, preferences 5.
export const WEIGHTS = { materials: 35, tools: 25, budget: 15, skill: 10, time: 10, prefs: 5 };
const STOP = new Set(["the", "and", "for", "with", "can", "what", "make", "build", "something", "that", "this", "want", "need", "from", "i", "a", "an", "of", "to", "my", "me", "get", "have"]);
export const SKILL_NAMES = ["", "beginner", "intermediate", "advanced", "expert"];

export function keywords(q: string): string[] {
  return [...new Set(q.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !STOP.has(t)))].slice(0, 8);
}

export function rankProjects(projects: ProjectDetail[], items: WorkshopItem[], tools: string[], prefs: Prefs, useWorkshop: boolean, supplyNames: string[] = [], canon?: (s: string) => string): Ranked[] {
  const kws = keywords(prefs.q);
  const max = 100 - (useWorkshop ? 0 : WEIGHTS.materials + WEIGHTS.tools);
  return projects.map((p) => {
    const m = matchProject(p, items, tools, supplyNames, canon);
    const reasons: string[] = [];
    const parts: Parts = { materials: 0, tools: 0, budget: 0, skill: 0, time: 0, prefs: 0 };

    if (useWorkshop) {
      parts.materials = WEIGHTS.materials * m.mf;
      parts.tools = WEIGHTS.tools * m.tf;
      reasons.push(`Lumber: ${m.woodExact} exact fit${m.woodClose ? `, ${m.woodClose} close fit` : ""} of ${m.woodTotal}.`);
      reasons.push(`Tools: you have ${m.toolsHave} of ${m.toolsTotal}.`);
    }

    if (prefs.budget === null) parts.budget = WEIGHTS.budget;
    else {
      const over = m.extraCost - prefs.budget;
      parts.budget = over <= 0 ? WEIGHTS.budget : WEIGHTS.budget * Math.max(0, 1 - over / Math.max(prefs.budget, 20));
      reasons.push(over <= 0 ? `About $${m.extraCost} still to buy, within your $${prefs.budget} budget.` : `About $${m.extraCost} still to buy, $${Math.round(over)} over your $${prefs.budget} budget.`);
    }

    const lvl = p.difficulty;
    parts.skill = lvl <= prefs.skill ? WEIGHTS.skill : lvl === prefs.skill + 1 ? WEIGHTS.skill * 0.4 : 0;
    reasons.push(lvl <= prefs.skill ? `${SKILL_NAMES[lvl]} level, within your skill.` : `${SKILL_NAMES[lvl]} level, ${lvl - prefs.skill} step${lvl - prefs.skill > 1 ? "s" : ""} above your ${SKILL_NAMES[prefs.skill]} level.`);

    if (prefs.hours === null) parts.time = WEIGHTS.time;
    else {
      parts.time = p.active_hours <= prefs.hours ? WEIGHTS.time : WEIGHTS.time * Math.max(0, 1 - (p.active_hours - prefs.hours) / prefs.hours);
      reasons.push(p.active_hours <= prefs.hours ? `${p.active_hours} working hours, within your ${prefs.hours}.` : `${p.active_hours} working hours, over your ${prefs.hours}.`);
    }

    if (!kws.length) parts.prefs = WEIGHTS.prefs;
    else {
      const hay = `${p.title} ${p.description ?? ""} ${p.category} ${p.primary_wood ?? ""}`.toLowerCase();
      const hit = kws.filter((k) => hay.includes(k));
      parts.prefs = WEIGHTS.prefs * (hit.length / kws.length);
      reasons.push(hit.length ? `Matches your words: ${hit.join(", ")}.` : `Doesn't match your words (${kws.join(", ")}).`);
    }

    const total = Object.values(parts).reduce((a, b) => a + b, 0);
    return { p, m, parts, max, score: Math.round((100 * total) / max), reasons, blocked: m.requiredMissing.length > 0 };
  }).sort((a, b) => b.score - a.score || a.m.extraCost - b.m.extraCost);
}
