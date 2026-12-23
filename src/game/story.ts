import { getState, subscribe, updateState } from "../core/state";
import { hasRadioMessage, type ChatKind } from "../ui/computer/chat";
import { notify } from "../ui/computer/notifications";
import { isTutorialRunning } from "./tutorial/steps";
import { goal, has, restored } from "./investigation";

let nextMessageAt = 0;
export function queueStoryMessage(
  who: string,
  text: string,
  kind: ChatKind = "story",
  gapMs = 900,
  once = false,
): void {
  if (once && hasRadioMessage(who, text, kind)) return;
  const now = performance.now();
  const step = getState().tutorialStep;
  nextMessageAt = Math.max(now, nextMessageAt) + gapMs;
  window.setTimeout(() => {
    if (isTutorialRunning(step) && getState().tutorialStep !== step) return;
    if (!once || !hasRadioMessage(who, text, kind)) notify(who, text, kind);
  }, nextMessageAt - now);
}

export function initStory(onGameReady: () => void): void {
  const start = () => {
    if (sessionStorage.getItem("case7:demo:intro-dismissed") !== "1") {
      window.setTimeout(start, 250);
      return;
    }
    onGameReady();
    const seen = new Set(getState().clues.map((c) => c.id));
    let briefed = false;
    subscribe((s) => {
      for (const el of document.querySelectorAll(
        "#goalText, [data-case-goal]",
      )) {
        el.textContent = goal(s);
      }
      if (isTutorialRunning(s.tutorialStep)) return;
      if (!briefed) {
        briefed = true;
        if (
          !s.finds.some((f) => f.id === "find-damaged-sheet") &&
          !s.visits.includes("k1")
        ) {
          queueStoryMessage(
            "Павел",
            "Установите, где в 1975 году жил отряд «Искра». Проверьте список смены и планы лагеря.",
            "story",
            650,
            true,
          );
          queueStoryMessage(
            "Серёжа",
            "Третьего корпуса на карте нет. Даша нашла в каталоге схему после реконструкции.",
            "story",
            1250,
            true,
          );
        }
      }
      for (const c of s.clues) {
        if (seen.has(c.id)) continue;
        seen.add(c.id);
        if (c.id === "clue-damaged-sheet")
          queueStoryMessage(
            "Даша",
            "В июльском дневнике вклейка за следующий год. Посмотри ещё конверт Веры.",
          );
        if (c.id === "clue-tape")
          queueStoryMessage(
            "Семён",
            "Он говорит о снимке из альбома. Если номер не разобрать, проверь опись.",
          );
        if (c.id === "clue-cipher-note")
          queueStoryMessage(
            "Серёжа",
            "В клубе тоже есть сцена. Но по ведомости ящики с декорациями летом 1976-го передали на эстраду.",
          );
        if (c.id === "clue-cache")
          queueStoryMessage(
            "Павел",
            "Человек мог пропасть в сорок втором и попасть в госпиталь позже. Сверьте отчества и адресатов.",
          );
      }
      const done: Record<string, boolean> = {
        "task-find-trace": ["find-cipher-note", "find-loose-letter"].every(
          (id) => s.finds.some((f) => f.id === id),
        ),
        "task-envelope": has(s, "doc-envelope"),
        "task-index": has(s, "doc-envelope"),
        "task-army": has(s, "answer-army"),
        "task-cache": restored(s, "cache"),
        "task-check-identity": has(s, "identities-checked"),
      };
      if (s.tasks.some((t) => !t.done && done[t.id]))
        updateState({
          tasks: s.tasks.map((t) => (done[t.id] ? { ...t, done: true } : t)),
        });
    });
  };
  start();
}
