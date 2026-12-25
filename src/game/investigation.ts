import type { GameState } from "../core/state";
import { isActiveStep } from "./tutorial/steps";
import { TUTORIAL_HINTS } from "../data/tutorial";

type State = Readonly<GameState>;
export const has = (s: State, id: string) => s.readDocs.includes(id);
export const restored = (s: State, id: string) =>
  s.clues.some((c) => c.id === "clue-" + id);
export const replies = [
  "doc-hospital-list",
  "doc-fedotov-card",
  "doc-field-report",
];
export const readyToRequest = (s: State) =>
  ["damaged-sheet", "loose-letter", "tape", "cipher-note", "cache"].every(
    (id) => restored(s, id),
  ) &&
  [
    "family-letter",
    "doc-envelope",
    "doc-iskra-request",
    "doc-iskra-reply",
  ].every((id) => has(s, id));
export const readyToCompare = (s: State) =>
  readyToRequest(s) &&
  has(s, "archive-arrived") &&
  replies.every((id) => has(s, id)) &&
  has(s, "answer-region");

export function goal(s: State): string {
  if (isActiveStep(s.tutorialStep))
    return TUTORIAL_HINTS[s.tutorialStep] ?? "Откройте папку на столе.";
  if (has(s, "case-finished"))
    return "Отчёт принят. Поиск Ивана Степановича продолжается.";
  const need = (place: string, name: string) =>
    s.visits.includes(place)
      ? "Завершите день, чтобы получить материалы на стол."
      : "Отправьте группу: " + name + ".";
  const found = (id: string) => s.finds.some((f) => f.id === "find-" + id);
  if (!found("damaged-sheet"))
    return s.visits.includes("k1")
      ? need("k1", "")
      : "Сверьте список «Искры» и планы лагеря. Найдите бывший третий корпус.";
  if (!restored(s, "damaged-sheet"))
    return "Очистите дневник «Искры» на столе.";
  if (!has(s, "family-letter"))
    return "Откройте конверт Веры у восстановленного дневника.";
  if (!found("tape") && !s.visits.includes("club"))
    return need("club", "клуб, стенд «Никто не забыт»");
  if (!found("cipher-note")) return need("k2", "второй корпус, подоконник");
  if (!found("tape")) return need("club", "клуб");
  if (!restored(s, "loose-letter"))
    return "Восстановите письмо Николая Петровича.";
  if (!restored(s, "tape")) return "Очистите запись встречи с ветераном.";
  if (!has(s, "doc-envelope"))
    return "Найдите конверт по номеру снимка или через «Опись» в каталоге.";
  if (!restored(s, "cipher-note")) return "Расшифруйте записку С. Колесникова.";
  if (!found("cache")) return need("stage", "летняя эстрада");
  if (!restored(s, "cache")) return "Очистите доску из тайника на столе.";
  if (!has(s, "doc-iskra-request") || !has(s, "doc-iskra-reply"))
    return "Каталог → «Искра». Прочтите запрос 1975 года и ответ 1976 года.";
  if (!has(s, "answer-army"))
    return "Каталог → «Запрос». Запросите обе записи.";
  if (!has(s, "archive-arrived")) return "Завершите день. Ответы придут утром.";
  if (!replies.every((id) => has(s, id)))
    return "Каталог → «Федотов». Прочтите обе карточки и донесение.";
  if (!has(s, "answer-region"))
    return "Каталог → «Книга памяти». Уточните название области.";
  return has(s, "identities-checked")
    ? "Соберите четыре карточки и передайте отчёт Павлу."
    : "На доске дела разделите документы двух Федотовых.";
}
