import type { GameState } from "../core/state";
import { BOARD_CARD_TEMPLATES } from "../data/board";
import { FIND_TEMPLATES, RESTORATIONS } from "../data/finds";
import { CLUE_TEMPLATES } from "../data/clues";

// Keep discovery dates, progress, notes, and the board layout. Refresh copied story data.
export function upgradeNarrative(s: GameState): GameState {
  for (const f of s.finds) {
    Object.assign(
      f,
      FIND_TEMPLATES.find((t) => t.id === f.id),
    );
    if (f.outcome && RESTORATIONS[f.id]) {
      f.outcome.text = RESTORATIONS[f.id].result.text;
      if (f.outcome.digitsLost)
        f.outcome.text = f.outcome.text.replace("4973", "[неразборчиво]");
    }
  }
  const club = s.finds.find((f) => f.placeId === "club");
  if (club && !s.finds.some((f) => f.id === "find-theatre")) {
    s.finds.push({
      ...FIND_TEMPLATES.find((t) => t.id === "find-theatre")!,
      day: club.day,
      status: "new",
    });
  }
  const speakers: Record<string, string> = {
    Командир: "Павел",
    Артём: "Семён",
    Лёша: "Серёжа",
  };
  s.radioHistory = s.radioHistory.map((m) => ({
    ...m,
    who: speakers[m.who] ?? m.who,
  }));
  s.tasks = [];
  for (const clue of s.clues) {
    const t = CLUE_TEMPLATES.find((t) => t.id === clue.id);
    if (!t) continue;
    const content =
      s.finds.find((f) => f.id === clue.findId)?.outcome?.digitsLost && t.onLost
        ? t.onLost
        : t;
    clue.text = content.text;
    clue.title = t.title;
    if (content.task)
      s.tasks.push({ ...content.task, clueId: t.id, done: false });
  }
  for (const card of s.boardCards)
    Object.assign(
      card,
      BOARD_CARD_TEMPLATES.find((t) => t.id === card.id),
    );
  if (
    s.readDocs.includes("answer-army") &&
    !s.readDocs.includes("archive-arrived")
  )
    s.readDocs.push("archive-arrived");
  if (
    s.tutorialStep === "dispatch" &&
    !s.visits.includes("gate") &&
    !s.hoursLeft
  )
    s.hoursLeft = 1;
  return s;
}
