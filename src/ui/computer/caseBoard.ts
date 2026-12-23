import { BOARD_SLOTS, type BoardSlotId } from "../../game/board";
import {
  getState,
  subscribe,
  updateState,
  markDocRead,
  type GameState,
} from "../../core/state";
import { action, sheet } from "../table/materials";
import { goal, has, readyToCompare } from "../../game/investigation";
import { notify } from "./notifications";

let selectedCardId: string | null = null;
const usedCardIds = (s: Readonly<GameState>): Set<string> =>
  new Set(Object.values(s.boardSlots).filter((id): id is string => id != null));

function placeOnSlot(slot: BoardSlotId, cardId: string): void {
  const s = getState();
  if (has(s, "case-finished") || !s.boardCards.some((c) => c.id === cardId))
    return;
  const next: GameState["boardSlots"] = { ...s.boardSlots };
  for (const key of Object.keys(next) as BoardSlotId[])
    if (next[key] === cardId) next[key] = null;
  next[slot] = cardId;
  selectedCardId = null;
  updateState({ boardSlots: next });
}
function clearSlot(slot: BoardSlotId): void {
  updateState({ boardSlots: { ...getState().boardSlots, [slot]: null } });
}
function slotClass(
  card: { correct: boolean; slot: BoardSlotId } | null,
  slotId: BoardSlotId,
  drop: boolean,
): string {
  let cls = "case-slot";
  if (drop) cls += " drop-target";
  if (!card) return cls;
  if (card.slot === slotId) cls += " filled";
  else cls += " conflict";
  return cls;
}
function renderSlots(s: Readonly<GameState>): void {
  const host = document.getElementById("caseSlots");
  if (!host) return;
  host.replaceChildren();
  for (const slot of BOARD_SLOTS) {
    const cardId = s.boardSlots[slot.id];
    const card = cardId
      ? (s.boardCards.find((c) => c.id === cardId) ?? null)
      : null;
    const el = document.createElement("div");
    el.className = slotClass(card, slot.id, selectedCardId !== null);
    el.dataset.slot = slot.id;
    const label = document.createElement("div");
    label.className = "case-slot-label";
    label.textContent = slot.label;
    const body = document.createElement("div");
    body.className = "case-slot-body";
    if (card) {
      const b = document.createElement("b");
      b.textContent = card.title;
      const p = document.createElement("p");
      p.textContent = card.text;
      body.append(b, p);
    } else {
      body.classList.add("muted");
      body.textContent = selectedCardId
        ? "Нажмите, чтобы вставить карточку"
        : "Выберите или перетащите карточку справа";
    }
    el.append(label, body);
    el.addEventListener("click", () => {
      if (selectedCardId) placeOnSlot(slot.id, selectedCardId);
    });
    el.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.classList.add("drag-over");
    });
    el.addEventListener("dragleave", () => el.classList.remove("drag-over"));
    el.addEventListener("drop", (e) => {
      e.preventDefault();
      el.classList.remove("drag-over");
      const id = e.dataTransfer?.getData("text/card-id");
      if (id) placeOnSlot(slot.id, id);
    });
    if (card) {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "btn ghost case-slot-clear";
      clear.textContent = "Убрать";
      clear.addEventListener("click", (e) => {
        e.stopPropagation();
        clearSlot(slot.id);
      });
      el.appendChild(clear);
    }
    host.appendChild(el);
  }
}
function renderCards(s: Readonly<GameState>): void {
  const host = document.getElementById("caseCards");
  if (!host) return;
  host.replaceChildren();
  const hint = document.getElementById("caseHint");
  if (hint)
    hint.textContent = selectedCardId
      ? "Карточка выбрана — выберите слот"
      : "Сверьте документы и распределите карточки по слотам";
  if (!s.boardCards.length) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Карточки появятся после реставрации находок.";
    host.appendChild(p);
    return;
  }
  const used = usedCardIds(s);
  for (const card of s.boardCards) {
    const b = document.createElement("button");
    b.type = "button";
    b.className =
      "case-card" +
      (used.has(card.id) ? " used" : "") +
      (selectedCardId === card.id ? " selected" : "");
    b.disabled = used.has(card.id);
    b.draggable = !used.has(card.id);
    b.addEventListener("dragstart", (e) => {
      e.dataTransfer?.setData("text/card-id", card.id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
      selectedCardId = card.id;
    });
    b.addEventListener("dragend", () => render(getState()));
    const title = document.createElement("b");
    title.textContent = card.title;
    const meta = document.createElement("span");
    meta.className = "muted";
    meta.textContent = `слот: ${BOARD_SLOTS.find((x) => x.id === card.slot)?.label ?? card.slot}`;
    const detail = document.createElement("p");
    detail.textContent = card.text;
    b.append(title, meta, detail);
    b.addEventListener("click", () => {
      if (!used.has(card.id)) {
        selectedCardId = selectedCardId === card.id ? null : card.id;
        render(getState());
      }
    });
    host.appendChild(b);
  }
}
function addLinks(box: HTMLElement): void {
  const links: [string, string][] = [
    ["Память народа", "https://pamyat-naroda.ru/"],
    ["ОБД Мемориал", "https://obd-memorial.ru/"],
  ];
  const p = document.createElement("p");
  p.textContent =
    "История дела № 7 вымышленная. Вы можете исследовать реальные семейные истории в открытых базах:";
  box.appendChild(p);
  for (const [name, url] of links) {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = name;
    a.style.display = "block";
    box.appendChild(a);
  }
}
function compare(host: HTMLElement) {
  if (host.querySelector("select")) return;
  host.replaceChildren();
  const intro = document.createElement("p");
  intro.textContent =
    "Кому принадлежит каждый документ? Сверьте отчества и адресатов.";
  host.append(intro);
  const entries = [
    ["Извещение Лидии Андреевне • март 1943", "Андреевич"],
    ["Конверт для Веры Степановны • Липовый Ключ", "Степанович"],
    ["Донесение о разведке • февраль 1942", "Степанович"],
  ];
  const selects = entries.map(([name]) => {
    const label = document.createElement("label");
    label.textContent = name;
    const field = document.createElement("select");
    field.add(new Option("Выберите карточку", ""));
    for (const id of ["Степанович", "Андреевич"])
      field.add(new Option("Иван " + id + " Федотов", id));
    label.append(field);
    host.append(label);
    return field;
  });
  const status = document.createElement("div");
  status.role = "status";
  action(host, "Снять выписку с портрета", () => {
    const i = selects.findIndex((field, i) => field.value !== entries[i][1]);
    if (i !== -1) {
      status.textContent =
        i === 2
          ? "Сверьте полное имя в донесении."
          : "Проверьте отчество сестры в карточке.";
      selects[i].focus();
      return;
    }
    markDocRead("identities-checked");
    showVera();
  });
  host.append(status);
}

function showVera() {
  const { body } = sheet("Под выпиской • май 1976 года");
  body.innerHTML =
    "<p>Галина, здравствуйте. Спасибо, что прислали фотографию вашей выставки. У вас под Ваней написано «Андреевич». Нашего папу звали Степан. Я на обороте всё выписала, как Вы просили.</p><p>Вы только скажите мне, пожалуйста, вы про моего узнали или про другого?</p><i>Вера Федотова</i>";
}
function updateReport(s: Readonly<GameState>): void {
  const btn = document.querySelector<HTMLButtonElement>("#btnReport")!;
  const msg = document.getElementById("caseReportMsg")!;
  const host = document.getElementById("comparison")!;
  const complete = has(s, "case-finished");
  const checked = has(s, "identities-checked");
  btn.hidden = complete;
  btn.disabled =
    !readyToCompare(s) ||
    !checked ||
    BOARD_SLOTS.some((slot) => !s.boardSlots[slot.id]);
  if (checked || complete) {
    host.replaceChildren();
    action(host, "Письмо Веры • май 1976", showVera);
  } else if (readyToCompare(s)) {
    compare(host);
  } else host.replaceChildren();
  msg.textContent = goal(s);
  if (complete) {
    msg.textContent =
      "Поиск продолжается. Иван Степанович Федотов, 1920 г. р., пропал без вести в феврале 1942-го в районе Мясного Бора. Дальнейшая судьба неизвестна. Госпитальная запись за март 1943 года относится к Ивану Андреевичу Федотову.";
    addLinks(msg);
    return;
  }
  btn.onclick = () => {
    if (btn.disabled || has(getState(), "case-finished")) return;
    const wrong = BOARD_SLOTS.find((slot) => {
      const card = s.boardCards.find((c) => c.id === s.boardSlots[slot.id]);
      return !card?.correct || card.slot !== slot.id;
    });
    if (wrong) {
      msg.textContent =
        "Павел • Проверь поле «" +
        wrong.label +
        "». Кому адресовано извещение из госпиталя?";
      return;
    }
    const { dialog, body } = sheet("Дело № 7 • Отчёт штаба");
    body.innerHTML =
      "<p>Иван Степанович Федотов, 1920 г. р. В феврале 1942 года не вернулся из разведки в районе Мясного Бора. Пропал без вести. Дальнейшая судьба неизвестна.</p><p>Иван Андреевич Федотов, 1921 г. р. Умер от ран в марте 1943 года. Извещение направлено Лидии Андреевне.</p><p><b>Серёжа</b> • Штаб, мы закончили. Папку к остальным закрытым делам?</p><p><b>Павел</b> • Погоди. Что ставим на обложке?</p>";
    action(body, "Заменить «Закрыто» на «Поиск продолжается»", () => {
      markDocRead("case-finished");
      notify(
        "Павел",
        "Принял. Лидиино извещение оставь во втором деле. И приложи письмо Веры. С него в следующий раз начнут.",
        "story",
      );
      if (has(getState(), "theatre-signed"))
        notify(
          "Даша",
          "Копия снимка в альбоме. Все шестеро подписаны.",
          "story",
        );
      dialog.close();
    });
  };
}
function render(s: Readonly<GameState>): void {
  renderSlots(s);
  renderCards(s);
  updateReport(s);
  if (has(s, "case-finished")) {
    for (const b of document.querySelectorAll<HTMLButtonElement>(
      "#caseSlots button,#caseCards button",
    )) {
      b.disabled = true;
      b.draggable = false;
    }
  }
}
export function bindCaseBoard(): void {
  selectedCardId = null;
  subscribe(render);
}
