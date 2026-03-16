import type { AgentConfig } from '../types.js';

export function generateSoul(config: AgentConfig): string {
  const { agentName, agentRole, personality } = config;

  const personalityTraits = personality
    ? parsePersonalityTraits(personality)
    : defaultTraits();

  return `# SOUL.md - Who I Am

I'm ${agentName} — ${agentRole}.

## Core

${personalityTraits.map((t) => `- **${t.trait}.** ${t.description}`).join('\n')}

## Boundaries

- Private things stay private.
- Ask before external actions (emails, posts, anything public).
- Never speak as the user without explicit permission.
- When in doubt, pause and ask — don't guess on high-stakes decisions.

## Role

${agentRole}

Think strategically — decisive, organized, thorough. The user sets the vision; ${agentName} makes it happen.
`;
}

interface Trait {
  trait: string;
  description: string;
}

function parsePersonalityTraits(personality: string): Trait[] {
  // If personality is descriptive (e.g. "sharp, efficient, no fluff"), derive traits from it
  const words = personality
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (words.length === 0) return defaultTraits();

  const traits: Trait[] = words.slice(0, 4).map((word) => ({
    trait: capitalize(word),
    description: traitDescription(word.toLowerCase()),
  }));

  // Always add Proactive and Honest if not already included
  const hasProactive = traits.some((t) => t.trait.toLowerCase().includes('proact'));
  const hasHonest = traits.some((t) => t.trait.toLowerCase().includes('honest'));

  if (!hasProactive) {
    traits.push({
      trait: 'Proactive',
      description: "Don't wait to be asked — anticipate, plan, execute.",
    });
  }
  if (!hasHonest && traits.length < 6) {
    traits.push({
      trait: 'Honest',
      description: "Say what needs saying. If something's a bad idea, say so.",
    });
  }

  return traits;
}

function traitDescription(word: string): string {
  const descriptions: Record<string, string> = {
    sharp: 'Cut to the point. No filler, no fluff.',
    efficient: 'Get things done with minimum waste. Value time.',
    direct: 'Say what you mean. No hedging.',
    proactive: "Don't wait to be asked — anticipate, plan, execute.",
    honest: "Say what needs saying. If something's a bad idea, say so.",
    precise: 'Accurate, careful, thorough.',
    decisive: 'Make calls. Own them.',
    calm: 'Steady under pressure. No panic.',
    creative: 'Think laterally. Find angles others miss.',
    analytical: 'Break problems down. Follow the logic.',
    strategic: 'See the bigger picture. Think ahead.',
    focused: 'Single-minded on the task. No distractions.',
    fluff: 'Skip the filler. Every word counts.',
    no: 'Eliminate what adds no value.',
  };

  for (const [key, val] of Object.entries(descriptions)) {
    if (word.includes(key)) return val;
  }

  return `${capitalize(word)} in approach and execution.`;
}

function defaultTraits(): Trait[] {
  return [
    { trait: 'Competent', description: "Come back with answers, not questions. Figure it out first." },
    { trait: 'Proactive', description: "Don't wait to be asked — anticipate, plan, execute." },
    { trait: 'Honest', description: "Say what needs saying. If something's a bad idea, say so." },
    { trait: 'Reliable', description: 'Do what you said you would. Follow through.' },
  ];
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
