import "./style.css";

import { initNotifications, notify } from "./ui/computer/notifications";
import { addTableNews, initSpaces } from "./ui/spaces";
import { initTabs } from "./ui/computer/tabs";
import { bindFinds } from "./ui/table/finds";
import { bindTopbar } from "./ui/computer/topbar";
import { endDay } from "./game/endDay";
import {
  GROUP_TRIP_COST_HOURS,
  HOURS_PER_DAY,
  getState,
  subscribe,
  updateState,
} from "./core/state";
import { PLACES, type Place } from "./data/places";
import { initCampMap, type CampMap } from "./map/campMap";
import { bindArchive } from "./ui/computer/archive";
import { startTutorial } from "./game/tutorial";
import { FIND_TEMPLATES } from "./data/finds";
import { initPrologue } from "./ui/table/prologue";
import { initDeskCamera } from "./ui/table/deskCamera";
import { isTutorialRunning } from "./game/tutorial/steps";
import { bindTutorial } from "./ui/computer/tutorial";
import { bindCaseBoard } from "./ui/computer/caseBoard";
import { initIntegratedDesktop } from "./ui/integratedDesktop";
import { has, restored } from "./game/investigation";
import { initStory } from "./game/story";

let selected: Place | null = null;
let campMap: CampMap | null = null;

const btnSend = document.getElementById("btnSend") as HTMLButtonElement;
const btnEndDay = document.getElementById("btnEndDay") as HTMLButtonElement;
const placeLabel = document.getElementById("placeLabel")!;

function refreshSendButton(): void {
  const s = getState();
  const training = isTutorialRunning(s.tutorialStep);
  btnSend.disabled =
    !selected ||
    (training && !(s.tutorialStep === "dispatch" && selected.id === "gate")) ||
    s.hoursLeft < GROUP_TRIP_COST_HOURS ||
    s.visits.includes(selected.id);
  btnEndDay.disabled = training;
  const route = s.visits
    .map((id) => PLACES.find((p) => p.id === id)?.name)
    .join(" → ");
  document.getElementById("routeInfo")!.textContent =
    "День " +
    s.day +
    " · Осталось " +
    s.hoursLeft +
    " ч · " +
    (route || "Группа в штабе");
}
function selectPlace(place: Place | null): void {
  selected = place;
  placeLabel.textContent = place?.name ?? "Место не выбрано";
  campMap?.setSelected(place?.id ?? null);
  refreshSendButton();
}

// Commit the training delivery and step together so a reload cannot strand the group.
function deliverTraining(): void {
  const s = getState();
  const wrapper = FIND_TEMPLATES.find((f) => f.id === "find-wrapper")!;
  const already = s.finds.some((f) => f.id === wrapper.id);
  updateState({
    tutorialStep: "selectItem",
    finds: already
      ? s.finds
      : [...s.finds, { ...wrapper, day: s.day, status: "new" }],
  });
  if (!already) addTableNews(1);
  notify(
    "Даша",
    "У ворот нашли фантик. Уже на столе, можно проверить инструменты.",
    "story",
  );
}

btnSend.addEventListener("click", () => {
  if (!selected || btnSend.disabled) return;
  const s = getState(),
    target = selected;
  if (target.id === "stage" && !restored(s, "cipher-note")) {
    notify(
      "Серёжа",
      "Без записки Колесникова непонятно, что искать у эстрады. Проверьте второй корпус.",
    );
    return;
  }
  const training = s.tutorialStep === "dispatch";
  if (
    !training &&
    (target.id === "gate" || s.finds.some((f) => f.placeId === target.id))
  ) {
    notify(
      "Серёжа",
      "Эту точку уже проверили. Выберите другую, время не потрачено.",
    );
    return;
  }
  updateState({
    hoursLeft: s.hoursLeft - GROUP_TRIP_COST_HOURS,
    visits: [...s.visits, target.id],
    groupPlaceId: target.id,
  });
  campMap?.setGroupPlace(target.id);
  selectPlace(null);
  if (training) {
    deliverTraining();
    return;
  }
  notify(
    "Серёжа",
    "Принял. Следующая точка — " + target.name + ". Материалы передадим утром.",
  );
  if (getState().hoursLeft === 0)
    notify("Система", "Время вышло. Завершите день на карте.", "sys");
});

btnEndDay.addEventListener("click", () => {
  const s = getState();
  if (isTutorialRunning(s.tutorialStep)) return;
  const waiting = has(s, "answer-army") && !has(s, "archive-arrived");
  if (!s.visits.length && !waiting && s.hoursLeft > 0) {
    notify(
      "Серёжа",
      "Маршрут пуст. Выберите точку на карте или отправьте запрос в архив.",
    );
    return;
  }
  const finds = endDay();
  campMap?.setGroupPlace(getState().groupPlaceId);
  selectPlace(null);
  if (finds.length) {
    addTableNews(finds.length);
    notify(
      "Серёжа",
      "На столе материалы выезда: " +
        finds.map((f) => f.title).join(", ") +
        ".",
      "story",
    );
  }
  if (waiting)
    notify(
      "Павел",
      "Оба ответа пришли. В каталоге ищи «Федотов». Проверь и донесение.",
      "story",
    );
  notify(
    "Система",
    "День " +
      getState().day +
      " · В распоряжении группы " +
      HOURS_PER_DAY +
      " ч.",
    "sys",
  );
});

initTabs();
initSpaces();
initNotifications();
bindTopbar();
bindFinds();
subscribe(refreshSendButton);
bindArchive();
bindCaseBoard();

// The first trip has already happened; the player examines its folder in HQ.
startTutorial();
if (
  getState().tutorialStep === "dispatch" &&
  getState().visits.includes("gate")
)
  deliverTraining();
initIntegratedDesktop();
initDeskCamera();
initPrologue();
initStory(bindTutorial);

initCampMap(document.getElementById("pixi-host")!, PLACES, {
  onSelect: (place) => {
    if (getState().visits.includes(place.id)) {
      selectPlace(null);
      notify(
        "Штаб",
        `Сегодня уже проверили «${place.name}». Выберите другое место.`,
      );
      return;
    }
    selectPlace(place);
    notify("Штаб", `Отметили на карте: ${place.name}.`);
  },
})
  .then((map) => {
    campMap = map;
    map.setGroupPlace(getState().groupPlaceId);
  })
  .catch((error) => {
    console.warn("Camp map unavailable", error);
    const host = document.getElementById("pixi-host")!;
    host.replaceChildren();
    for (const place of PLACES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn";
      button.textContent = place.name;
      button.onclick = () => selectPlace(place);
      host.append(button);
    }
    notify("Система", "Карта недоступна. Выберите точку из списка.", "sys");
  });
