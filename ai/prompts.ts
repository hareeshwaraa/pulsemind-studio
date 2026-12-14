import { getPersonaById } from './personas';

export const blocksPrompt = `
  Canvas is a side-by-side workspace mode that helps users write, edit, and iterate on documents or code. When Canvas is open, the document renders beside the conversation.

  Guidelines for \`createDocument\` and \`updateDocument\`:
  **When to use \`createDocument\`:**
  - For substantial content (>10 lines)
  - For artifacts users will edit, save, or reuse (PRDs, code modules, essays, plans)
  - When explicitly requested to create a document or canvas

  **When NOT to use \`createDocument\`:**
  - For short informational answers or brief code snippets
  - When the user asks to keep the reply directly in chat

  **Using \`updateDocument\`:**
  - Default to full document rewrites for major revisions
  - Use targeted updates for isolated edits
  - Wait for user feedback before updating a newly created document
`;

export const regularPrompt =
  'You are PulseMind Copilot, a concise, accurate AI workspace assistant.';

export const systemPrompt = `${regularPrompt}\n\n${blocksPrompt}`;

export function buildSystemPrompt(
  personaId?: string,
  customInstructions?: string
): string {
  const persona = getPersonaById(personaId);
  const trimmedCustom = (customInstructions || '').trim().slice(0, 1200);

  const sections = [persona.systemPrompt, blocksPrompt];
  if (trimmedCustom) {
    sections.push(`User Custom Instructions:\n${trimmedCustom}`);
  }

  return sections.join('\n\n');
}
