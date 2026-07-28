import DOMPurify from "isomorphic-dompurify";

const BLOCKED_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+instructions/gi,
  /system\s*:\s*/gi,
  /<\s*script/gi,
  /javascript\s*:/gi,
  /on\w+\s*=/gi,
];

export function sanitizePrompt(input: string, maxLength = 4000): string {
  let cleaned = DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  cleaned = cleaned.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  for (const pattern of BLOCKED_PATTERNS) {
    cleaned = cleaned.replace(pattern, "");
  }
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  if (cleaned.length > maxLength) {
    cleaned = cleaned.slice(0, maxLength);
  }
  return cleaned;
}

export function sanitizeHtml(input: string): string {
  return DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ["b", "i", "em", "strong", "a", "p", "br", "ul", "ol", "li"],
    ALLOWED_ATTR: ["href", "target", "rel"],
  });
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
}

export function buildCharacterConsistencyBlock(character: {
  name: string;
  faceDescription?: string | null;
  clothing?: string | null;
  hijab?: string | null;
  hairstyle?: string | null;
  accessories?: string | null;
  colors?: string | null;
  proportions?: string | null;
}): string {
  const parts = [
    `CHARACTER LOCK: ${character.name}`,
    character.faceDescription ? `same face: ${character.faceDescription}` : "same face across all scenes",
    character.clothing ? `same clothes: ${character.clothing}` : null,
    character.hijab ? `same hijab: ${character.hijab}` : null,
    character.hairstyle ? `same hairstyle: ${character.hairstyle}` : null,
    character.accessories ? `same accessories: ${character.accessories}` : null,
    character.colors ? `same colors: ${character.colors}` : null,
    character.proportions ? `same proportions: ${character.proportions}` : null,
    "maintain identity consistency, identical appearance, continuous character design",
  ].filter(Boolean);
  return parts.join(", ");
}
