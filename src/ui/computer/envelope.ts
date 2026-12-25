import { getState, updateState } from "../../core/state";

const fragments = [
  "От кого\nИ. С. Федотов",
  "Место для марки\n◯  ◯  ◯",
  "Куда\nСмоленская обл.\nпос. Липовый Ключ",
  "Кому\nВере Степановне\nФедотовой",
];
export function assembleEnvelope(host: HTMLElement, done: () => void) {
  const hint = document.createElement("p");
  hint.textContent =
    "Соберите копию конверта. Отправитель слева вверху, марка справа вверху. Адрес назначения под отправителем. Выберите два фрагмента, чтобы поменять их местами.";
  const grid = document.createElement("div");
  grid.className = "envelope-grid";
  const status = document.createElement("p");
  status.role = "status";
  host.append(hint, grid, status);
  let selected = -1;
  function paint() {
    const order = getState().envelopeOrder;
    grid.replaceChildren();
    order.forEach((part, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = fragments[part];
      button.setAttribute("aria-pressed", String(selected === i));
      button.onclick = () => {
        if (selected < 0) {
          selected = i;
          button.setAttribute("aria-pressed", "true");
          return;
        }
        const next = order.slice();
        [next[selected], next[i]] = [next[i], next[selected]];
        selected = -1;
        updateState({ envelopeOrder: next });
        if (next.every((n, k) => n === k)) {
          done();
          return;
        }
        paint();
        grid.querySelectorAll("button")[i].focus();
        status.textContent = "Проверьте расположение полей конверта.";
      };
      grid.append(button);
    });
  }
  paint();
}
