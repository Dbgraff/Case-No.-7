import "./materials.css";
import portrait from "../../assets/ivan.webp";
import theatre from "../../assets/theatre.webp";
import { getState, markDocRead, updateFindStatus } from "../../core/state";
import { notify } from "../computer/notifications";

export function action(host: HTMLElement, label: string, run: () => void) {
  const b = document.createElement("button");
  b.className = "btn";
  b.type = "button";
  b.textContent = label;
  b.onclick = run;
  host.append(b);
  return b;
}
export function sheet(title: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "case-material";
  dialog.setAttribute("aria-label", title);
  const head = document.createElement("header");
  const h = document.createElement("strong");
  h.textContent = title;
  head.append(h);
  action(head, "Вернуться", () => dialog.close());
  const body = document.createElement("div");
  body.className = "material-body";
  dialog.append(head, body);
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.addEventListener("keydown", (e) => e.stopPropagation());
  dialog.showModal();
  return { body, dialog };
}

export function openFamily() {
  const { body } = sheet("Из конверта Веры • весна 1941 года");
  body.classList.add("family-letter");
  body.innerHTML = `<figure><img src="${portrait}" alt="Портрет Ивана Федотова в форме"><figcaption>«Наш Ваня. Маме этот больше всех нравится». Вера</figcaption></figure>
 <article><p>Здравствуй, мама!</p><p>Рукавицы получил. Ты зачем мне две левых положила? Я сперва хотел одну вывернуть, а потом подумал, что у отца теперь две правых. Спроси у него.</p>
 <p>Мы тут третий день возимся с одним мотором. С утра он у нас заводится, а как придёт заведующий послушать, так и всё. Сегодня я сам за ним сходил, привёл потихоньку, чтобы мотор не заметил.</p>
 <p>Вере скажи, пускай больше не лазит на лестницу. Я в клубе ролик сменил, теперь занавес и снизу ходит. Она первый раз дёрнула, он как разошёлся, а там Колька ещё в одних подтяжках. Чуть меня со сцены не согнали.</p>
 <p>Я тут на обороте нарисовал, куда бы у нас поставить верстак. Только не давай отцу пока прибивать. Я приеду, мы с ним ещё поспорим.</p>
 <p>Целую. Ваня.</p><details><summary>На обороте, рукой отца</summary>А дверь ты куда денешь?</details></article>`;
  markDocRead("family-letter");
}

const names = [
  "Борис Зуев",
  "Нина Крылова",
  "Анна Чернова",
  "Николай Серов",
  "Лиза Громова",
  "Виктор Орлов",
];
const stages = [
  "reverse",
  "program",
  "serov",
  "act",
  "list",
  "missing",
  "letter",
  "survivor",
  "signed",
];
export function openTheatre() {
  const { body } = sheet("После поклона • Липовый Ключ");
  body.classList.add("theatre");
  const figure = document.createElement("figure"),
    panel = document.createElement("article");
  body.append(figure, panel);
  let reverse = false;
  const chosen = names.map(() => "");
  function render() {
    const step = stages.filter((key) =>
      getState().readDocs.includes("theatre-" + key),
    ).length;
    function next() {
      markDocRead("theatre-" + stages[step]);
      if (step === 8) {
        updateFindStatus("find-theatre", "done");
        if (getState().readDocs.includes("case-finished"))
          notify(
            "Даша",
            "Я сделала копию для альбома. На этот раз все шестеро подписаны.",
            "story",
          );
      }
      reverse = false;
      render();
    }
    const status = document.createElement("p");
    status.role = "status";
    const wrong = (msg: string) => () => {
      status.textContent = msg;
    };
    const option = (text: string, fn = next) => action(panel, text, fn);
    figure.innerHTML = reverse
      ? `<blockquote>Театральный коллектив Дома культуры пос. Липовый Ключ.<br>Руководитель — тов. Чернова А. П.<br>После спектакля «Король поневоле». Май 1941 г.<hr>Верочке за корону. Ваню поблагодари за занавес. А. Ч.</blockquote>`
      : `<div class="cast"><img src="${theatre}" alt="Слева направо: юноша с текстом, девушка в цветастом платье, женщина с папкой, юноша с заплатой, девушка с косами, юноша в рубахе"></div>`;
    action(figure, reverse ? "Лицевая сторона" : "Перевернуть", () => {
      reverse = !reverse;
      if (step === 0) markDocRead("theatre-reverse");
      render();
    });
    panel.replaceChildren();
    switch (step) {
      case 0:
        panel.textContent =
          "Даша • Нашла ещё одну карточку. На обороте что-то написано.";
        break;
      case 1:
        panel.textContent = "В каталоге две Черновых. Чью карточку открыть?";
        option("А. И. Чернова • хор", wrong("Проверь инициалы на обороте."));
        option("А. П. Чернова • Дом культуры");
        break;
      case 2:
        panel.textContent =
          "Костюмерная. Н. Серову — пальто с белой заплатой. Б. Зуеву — картонная корона. Занавес после ремонта принял И. Федотов. Найди Серова на снимке.";
        if (!reverse)
          [11, 23, 36, 50, 64, 77].forEach((x, i) => {
            const b = action(
              figure.querySelector(".cast")!,
              String(i + 1),
              i === 3 ? next : wrong("Сверь костюм с ведомостью."),
            );
            b.style.left = x + "%";
            b.setAttribute("aria-label", "Человек " + (i + 1) + " слева");
          });
        break;
      case 3:
        panel.textContent =
          "«Король поневоле». Нищий — Н. Серов. Король — Б. Зуев. Портниха — Н. Крылова. Принцесса — Е. Громова. Стражник — В. Орлов. Постановка А. П. Черновой.";
        option("Открыть дело здания ДК");
        break;
      case 4:
        panel.textContent =
          "Июль 1941-го. Во время налёта в Доме культуры начался пожар. Обрушилось перекрытие над малым залом, где собирали реквизит для вывоза.";
        option("Проверить приложение к акту");
        break;
      case 5:
        panel.textContent =
          "Погибли Анна Павловна Чернова, Борис Зуев, Нина Крылова, Николай Серов и Виктор Орлов. Что известно о Лизе Громовой?";
        option("Погибла вместе со всеми", wrong("Её имени в списке нет."));
        option(
          "Спаслась",
          wrong("Отсутствия в списке для такого вывода мало."),
        );
        option("Пока неизвестно");
        break;
      case 6:
        panel.textContent =
          "Е. Громова • Два письма. Можно вернуться к ним позже.";
        option(
          "О школьном хоре",
          wrong("Пишет Елена Громова из другого района."),
        );
        option("Вере Федотовой");
        break;
      case 7:
        panel.innerHTML =
          "<b>Сентябрь 1941 года</b><p>Верочка, я в тот день ушла с первым возом. У меня все их платья, а из мальчишеского один Колин рукав. Я его отпорола, хотела перешить заплатку. Помнишь, зал смеялся, когда он ей нос вытер?</p><p>Если у тебя осталась наша карточка после «Короля поневоле», напиши мне, пожалуйста, кто за кем стоит. Я хочу подписать свою.</p>Лиза Громова.";
        option("Лиза пережила войну", wrong("Посмотри на дату письма."));
        option("Была жива в сентябре 1941-го");
        break;
      case 8: {
        panel.textContent =
          "Вера на полях — «Боря, Нина, Анна Павловна, Коля, ты, Витя». Подпиши снимок слева направо.";
        const fields = names.map((_, i) => {
          const select = document.createElement("select");
          select.setAttribute("aria-label", "Человек " + (i + 1));
          select.add(new Option(i + 1 + " • Имя", ""));
          for (const j of [2, 4, 3, 5, 1, 0])
            select.add(new Option(names[j], String(j)));
          select.value = chosen[i];
          select.onchange = () => {
            chosen[i] = select.value;
          };
          panel.append(select);
          return select;
        });
        option("Положить в альбом", () => {
          const bad = fields.findIndex((f, i) => f.value !== String(i));
          if (bad < 0) next();
          else {
            status.textContent = "Проверь место № " + (bad + 1);
            fields[bad].focus();
          }
        });
        break;
      }
      default:
        if (!reverse)
          figure
            .querySelector(".cast")!
            .insertAdjacentHTML(
              "afterend",
              "<figcaption>" + names.join(" · ") + "</figcaption>",
            );
        panel.textContent =
          "Липовый Ключ, май 1941 года. Пятеро погибли в июле. В сентябре Лиза написала Вере. Что с ней было дальше, мы пока не знаем.";
    }
    panel.append(status);
  }
  render();
}
