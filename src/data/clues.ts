import type { ClueTemplate } from "../game/clues";
export const CLUE_TEMPLATES: ClueTemplate[] = [
  {
    id: "clue-wrapper",
    findId: "find-wrapper",
    title: "Учебная находка",
    text: "Фантик помог освоить очистку. К делу № 7 не относится.",
  },
  {
    id: "clue-damaged-sheet",
    findId: "find-damaged-sheet",
    title: "Дневник «Искры»: Федотов, 1920",
    text: "Вклейка 1976 года уточняет отчество и два адреса. В конверте у дневника — довоенное письмо и портрет.",
    task: {
      id: "task-find-trace",
      title: "Продолжить поиск в лагере",
      description:
        "Осмотреть корпус 2, клуб и архивные материалы отряда «Искра».",
    },
  },
  {
    id: "clue-loose-letter",
    findId: "find-loose-letter",
    title: "Письмо ветерана: сомнение в годе",
    text: "Свидетель помнит февраль 1942 года и Мясной Бор, но не уверен в годе рождения бойца.",
    task: {
      id: "task-envelope",
      title: "Проверить адресата",
      description: "По кассете или описи найдите конверт в альбоме «Искры».",
    },
  },
  {
    id: "clue-tape",
    findId: "find-tape",
    title: "Альбом «Искры»",
    text: "За снимком № 4973 в альбоме вклеен конверт Ивана.",
    task: {
      id: "task-army",
      title: "Запросить обе записи",
      description:
        "После проверки материалов тайника откройте форму запроса в каталоге.",
    },
    onLost: {
      text: "Номер снимка не слышен. Найдите в каталоге опись альбома «Искры».",
      task: {
        id: "task-index",
        title: "Проверить опись",
        description:
          "Найдите в описи снимок выставочного щита и откройте конверт.",
      },
    },
  },
  {
    id: "clue-cipher-note",
    findId: "find-cipher-note",
    title: "Тайник под сценой",
    text: "«ПОД СЦЕНОЙ». По ведомости 1976 года ящики с декорациями перенесли из клуба на летнюю эстраду.",
    task: {
      id: "task-cache",
      title: "Открыть тайник «Искры»",
      description: "Отправьте группу к эстраде и исследуйте жестяную коробку.",
    },
  },
  {
    id: "clue-cache",
    findId: "find-cache",
    title: "Доска «Искры»",
    text: "На доске госпитальная выписка. Сверьте запрос и ответ в фонде «Искры».",
    task: {
      id: "task-check-identity",
      title: "Сверить личности",
      description: "Сопоставьте отчества, годы рождения и имена сестёр.",
    },
  },
];
