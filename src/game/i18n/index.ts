import type { Locale, LocalizedText } from '../types';
import { UI_TEXT, LOCALE_NAMES } from './ui';
import { SIGN_TEXT } from './signs';
import { DIALOGUE_SCENES } from './dialogues';

export const SUPPORTED_LOCALES: Locale[] = ['en', 'hi', 'mr', 'hinglish'];

export { LOCALE_NAMES, UI_TEXT, SIGN_TEXT, DIALOGUE_SCENES };

export function t(key: string, locale: Locale): string {
  const entry = UI_TEXT[key] ?? SIGN_TEXT[key];
  if (!entry) return key;
  return entry[locale] || entry.en || key;
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.en;
}

export function getSignText(key: string, locale: Locale): string {
  const entry = SIGN_TEXT[key];
  if (!entry) return key;
  return entry[locale] || entry.en || key;
}

export function findMissingTranslations(): string[] {
  const missing: string[] = [];
  for (const [key, entry] of Object.entries({ ...UI_TEXT, ...SIGN_TEXT })) {
    for (const loc of SUPPORTED_LOCALES) {
      if (!entry[loc] || entry[loc].trim().length === 0) {
        missing.push(`${key}:${loc}`);
      }
    }
  }
  for (const [sceneId, scene] of Object.entries(DIALOGUE_SCENES)) {
    for (const loc of SUPPORTED_LOCALES) {
      if (!scene.title[loc]?.trim()) missing.push(`scene:${sceneId}:title:${loc}`);
    }
    for (const [nodeId, node] of Object.entries(scene.nodes)) {
      for (const loc of SUPPORTED_LOCALES) {
        if (!node.text[loc]?.trim()) missing.push(`scene:${sceneId}:${nodeId}:text:${loc}`);
      }
      for (const choice of node.choices ?? []) {
        for (const loc of SUPPORTED_LOCALES) {
          if (!choice.text[loc]?.trim()) {
            missing.push(`scene:${sceneId}:${nodeId}:${choice.id}:${loc}`);
          }
        }
      }
    }
  }
  return missing;
}
