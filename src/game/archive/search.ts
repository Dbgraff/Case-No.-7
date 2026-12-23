import { has, readyToRequest, replies, restored } from "../investigation";
import { ARCHIVE_DOCS } from "../../data/archive";
import type { ArchiveDoc, ArchiveHit } from ".";
import type { GameState } from "../../core/state";

export function normalizeQuery(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^а-яa-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);
}
const norm = (s: string): string => s.toLowerCase().replace(/ё/g, "е");

export function isDocUnlocked(
  doc: ArchiveDoc,
  s: Readonly<GameState>,
): boolean {
  if (doc.id === "doc-archive-request" && !readyToRequest(s)) return false;
  if (
    replies.includes(doc.id) &&
    !(has(s, "archive-arrived") && has(s, "answer-army"))
  )
    return false;
  if (doc.id === "doc-memory-book" && !s.readDocs.includes("doc-fedotov-card"))
    return false;
  const u = doc.unlockAfter;
  if (!u) return true;
  if (
    u.findId &&
    !s.finds.some((f) => f.id === u.findId && f.status === "done")
  )
    return false;
  if (u.clueId && !s.clues.some((c) => c.id === u.clueId)) return false;
  return true;
}

export function searchArchive(
  query: string,
  s: Readonly<GameState>,
  readIds: ReadonlySet<string>,
): ArchiveHit[] {
  const toks = normalizeQuery(query);
  if (!toks.length) return [];
  return ARCHIVE_DOCS.filter((d) => isDocUnlocked(d, s))
    .filter((d) => {
      const keys = d.keywords.map(norm).concat(norm(d.title).split(/\s+/));
      return keys.some((k) =>
        toks.some(
          (t) =>
            k.length >= 3 &&
            (k.startsWith(t.slice(0, 6)) || t.startsWith(k) || k.includes(t)),
        ),
      );
    })
    .map((d) => ({
      id: d.id,
      title: d.title,
      source: d.source,
      read: readIds.has(d.id),
    }));
}

export function getArchiveDoc(id: string): ArchiveDoc | undefined {
  return ARCHIVE_DOCS.find((d) => d.id === id);
}
export function archiveWordChips(s: Readonly<GameState>): string[] {
  const set = new Set<string>(["ракета", "искра", "лагерь"]);
  set.add("план");
  set.add("список");
  if (restored(s, "cache")) set.add("запрос");
  if (has(s, "archive-arrived")) set.add("федотов");
  if (has(s, "doc-fedotov-card")) set.add("памяти");
  for (const f of s.finds) {
    if (f.status !== "done") continue;
    for (const w of f.searchWords ?? []) {
      const t = norm(w).replace(/[^а-яa-z0-9]/g, "");
      if (t.length >= 3) set.add(t);
    }
  }
  for (const id of s.readDocs) {
    const doc = ARCHIVE_DOCS.find((d) => d.id === id);
    for (const word of doc?.chipWords ?? []) set.add(norm(word));
  }
  for (const w of s.pinnedWords) set.add(w);
  return [...set].sort((a, b) => a.localeCompare(b, "ru"));
}
