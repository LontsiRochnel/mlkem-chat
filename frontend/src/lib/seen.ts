/** Dernier message vu par discussion, pour signaler les non-lus (local à ce navigateur). */
import type { ConversationSummary } from "./api";

export function loadSeen(owner: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(`mlkem.seen.${owner}`) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function storeSeen(owner: string, seen: Record<string, string>): void {
  try {
    localStorage.setItem(`mlkem.seen.${owner}`, JSON.stringify(seen));
  } catch {
    // Stockage indisponible : les non-lus ne sont simplement pas mémorisés.
  }
}

/** Vrai si le dernier message de la discussion vient du contact et n'a pas encore été vu. */
export function isUnread(c: ConversationSummary, owner: string, seen: Record<string, string>): boolean {
  return c.lastMessageFrom !== owner && c.lastMessageAt > (seen[c.username] ?? "");
}
