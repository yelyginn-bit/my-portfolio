// Отдельная подборка на /portfolio. У этих работ нет маршрутов и Kinescope ID.
type Media = { file: string; label: string; caption?: string };
type Film = Media & { duration: string; poster: string; landscape?: boolean };
type Still = Media & { alt: string; width: number; height: number };

export type Concept = {
  id: string;
  title: string;
  category: string;
  description: string;
  triptych?: boolean;
  films: [Film, ...Film[]];
  stills: [Still, ...Still[]];
};

const harborGame = "Игровой прототип · WebGL";
const harborStudio = "Постановочная сцена · Blender Cycles";

export const concepts: Concept[] = [
  {
    id: "fairstreet",
    title: "FairStreet",
    category: "Игровое окружение / Low-poly",
    description: "От фруктовой лавки до арки с часами тянутся два ряда прилавков. Для 219 объектов улицы хватило 73 уникальных мешей и одного текстурного атласа.",
    films: [{ file: "street.mp4", label: "Прогулка", duration: "0:15", poster: "street-poster.webp" }],
    stills: [
      { file: "street.webp", label: "Улица", alt: "Улица от лавок ZEST и BLOOM до арки с часами", width: 1440, height: 960 },
      { file: "diorama.webp", label: "Диорама", alt: "Торговый квартал FairStreet в изометрии", width: 1200, height: 1500 },
      { file: "plan.webp", label: "План", alt: "Вид сверху на два ряда по три торговых павильона", width: 1200, height: 1500 },
    ],
  },
  {
    id: "pulse",
    title: "PULSE ARENA",
    category: "Мобильный веб-прототип / 2.2",
    description: "Мобильный файтинг с сенсорным управлением. На шести аренах можно сражаться с ботами и смотреть решающие удары в замедленном повторе.",
    films: [{ file: "gameplay.mp4", label: "Запись боя", duration: "0:17", poster: "gameplay-poster.webp", landscape: true }],
    stills: [
      { file: "duel.webp", label: "Поединок", alt: "Синий и красный бойцы на платформе над облаками", width: 1688, height: 780 },
      { file: "arenas.webp", label: "Арены", alt: "Шесть арен PULSE ARENA с разным расположением платформ", width: 1600, height: 1350 },
      { file: "replay.webp", label: "Повтор", alt: "Замедленный повтор боя на арене с двумя маяками", width: 1688, height: 780 },
    ],
  },
  {
    id: "emberharbor",
    title: "Янтарная гавань",
    category: "Браузерный прототип / WebGL",
    description: "Восемь отметок от лавки ZEST через паром до Полярной линзы. В ролике без звука показан заданный маршрут героя в Chromium. Окраины пока существуют в виде макетов, сюжет и торговля в разработке.",
    films: [{ file: "ticket.mp4", label: "Билет на Меридиан", caption: harborGame, duration: "0:22", poster: "ticket-poster.webp" }],
    stills: [
      { file: "harbor.webp", label: "Обложка", caption: harborGame, alt: "Обложка «Янтарной гавани» с героем у входа на ярмарку", width: 1920, height: 1080 },
      { file: "meridian.webp", label: "Меридиан", caption: harborStudio, alt: "Мастерские с медными трубами и водяными колёсами у причала", width: 1792, height: 1120 },
      { file: "inlet.webp", label: "Два берега", caption: harborStudio, alt: "Канал с парусниками между торговым кварталом и мастерскими", width: 1792, height: 1120 },
      { file: "row.webp", label: "Улица", caption: harborStudio, alt: "Солнечная торговая площадь с гирляндами над мостовой", width: 1792, height: 1120 },
      { file: "zest.webp", label: "Лавка", caption: harborStudio, alt: "Бирюзовый киоск ZEST с полосатым навесом", width: 1500, height: 1800 },
      { file: "counter.webp", label: "Прилавок", caption: harborStudio, alt: "Продавец фруктов у пресса для сока крупным планом", width: 1440, height: 1080 },
      { file: "clock.webp", label: "Часы", caption: harborStudio, alt: "Арка с часами и флажками на фоне голубого неба", width: 1120, height: 1400 },
    ],
  },
  {
    id: "motion",
    triptych: true,
    title: "Motion Inserts",
    category: "3D и типографика / Blender",
    description: "Четыре перебивки для блога YELYGINN. Фокус переходит с хлопушки на объектив, диафрагма закрывается, а буквы слова «Пик» собираются в «Клип». Финальную склейку отмечает хлопушка. Обе версии без звука.",
    films: [
      { file: "landscape.mp4", label: "Монтаж 4:3", duration: "0:12", poster: "wide-poster.webp", landscape: true },
      { file: "vertical.mp4", label: "Монтаж 9:16", duration: "0:12", poster: "focus.webp" },
    ],
    stills: [
      { file: "focus.webp", label: "Фокус", alt: "Слово «Фокус» над хлопушкой и объективом", width: 900, height: 1600 },
      { file: "iris.webp", label: "Диафрагма", alt: "Девять лепестков диафрагмы внутри объектива", width: 900, height: 1600 },
      { file: "slate.webp", label: "Хлопушка", alt: "Раскрытая съёмочная хлопушка с надписью YELYGINN", width: 900, height: 1600 },
      { file: "clip.webp", label: "Клип", alt: "Буквы слова «Клип» над звуковой дорожкой", width: 900, height: 1600 },
    ],
  },
];
