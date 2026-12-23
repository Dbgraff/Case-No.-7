import { FIND_TEMPLATES } from "../data/finds";
import type { Find } from "./finds";
import {
  HOURS_PER_DAY,
  START_PLACE_ID,
  getState,
  updateState,
} from "../core/state";

export function endDay(): Find[] {
  const s = getState();
  // visits is the persisted route. The stage is only accepted after decoding.
  const found: Find[] = FIND_TEMPLATES.filter(
    (f) =>
      f.id !== "find-wrapper" &&
      s.visits.includes(f.placeId) &&
      !s.finds.some((old) => old.id === f.id) &&
      (f.id !== "find-cache" ||
        s.clues.some((c) => c.id === "clue-cipher-note")),
  ).map((f) => ({ ...f, day: s.day, status: "new" }));
  const readDocs = [...s.readDocs];
  if (readDocs.includes("answer-army") && !readDocs.includes("archive-arrived"))
    readDocs.push("archive-arrived");
  updateState({
    day: s.day + 1,
    hoursLeft: HOURS_PER_DAY,
    visits: [],
    groupPlaceId: START_PLACE_ID,
    finds: [...s.finds, ...found],
    readDocs,
  });
  return found;
}
