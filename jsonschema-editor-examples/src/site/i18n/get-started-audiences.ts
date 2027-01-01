import type { AppLocale } from "../../app-routing";

export type GetStartedAudienceId = "devs" | "users" | "owners";

export type GetStartedSlideId =
  | "devs-coding"
  | "devs-review"
  | "users-laptop"
  | "users-tablet"
  | "owners-editor"
  | "owners-review";

export type GetStartedAudience = {
  id: GetStartedAudienceId;
  title: string;
  body: string;
  href: string;
};

export type GetStartedAudienceSlide = {
  id: GetStartedSlideId;
  audienceId: GetStartedAudienceId;
  alt: string;
};

export type GetStartedAudienceContent = {
  audiencesHeading: string;
  carouselLabel: string;
  carouselPrev: string;
  carouselNext: string;
  carouselPause: string;
  carouselPlay: string;
  audiences: GetStartedAudience[];
  slides: GetStartedAudienceSlide[];
};

type AudienceCopy = {
  heading: string;
  carouselLabel: string;
  prev: string;
  next: string;
  pause: string;
  play: string;
  audiences: Record<GetStartedAudienceId, { title: string; body: string }>;
  alts: Record<GetStartedSlideId, string>;
};

const audienceHrefs: Record<GetStartedAudienceId, string> = {
  devs: "#get-started-steps",
  users: "#get-started-featured",
  owners: "#get-started-features",
};

const slideOrder: { id: GetStartedSlideId; audienceId: GetStartedAudienceId }[] = [
  { id: "devs-coding", audienceId: "devs" },
  { id: "users-laptop", audienceId: "users" },
  { id: "owners-editor", audienceId: "owners" },
  { id: "devs-review", audienceId: "devs" },
  { id: "users-tablet", audienceId: "users" },
  { id: "owners-review", audienceId: "owners" },
];

const copy: Record<AppLocale, AudienceCopy> = {
  de: {
    heading: "Für Devs, Endnutzer und Owner",
    carouselLabel: "Zielgruppen",
    prev: "Vorheriges Bild",
    next: "Nächstes Bild",
    pause: "Karussell pausieren",
    play: "Karussell fortsetzen",
    audiences: {
      devs: {
        title: "Entwicklerinnen und Entwickler",
        body: "Statt jedes Formular Feld für Feld zu programmieren, beschreiben Sie es — und erhalten ein prüfbares Formular. Weniger Custom-Code, schnellere Anpassungen.",
      },
      users: {
        title: "Endnutzerinnen und Endnutzer",
        body: "In den Szenarien finden Sie fertige Formulare — von Vorsorge und Schadenmeldung über Spedition und Bauprojekt bis Fahrzeugkonfigurator. Formular testen und JSON live mitverfolgen.",
      },
      owners: {
        title: "Owner eigener dynamischer Anwendungen",
        body: "Schema und Layout im Browser anpassen — Palette, Drag & Drop und Vorschläge für freie Felder. Layout, Stepper, Gruppen und Labels bleiben vom Datenmodell getrennt.",
      },
    },
    alts: {
      "devs-coding": "Entwicklerin arbeitet nachts an zwei Monitoren",
      "devs-review": "Zwei Entwickler skizzieren Formularfelder auf einem Whiteboard",
      "users-laptop": "Person füllt in der Straßenbahn ein Formular auf dem Smartphone aus",
      "users-tablet": "Person füllt auf einer Parkbank ein Formular auf dem Tablet aus",
      "owners-editor": "Owner ordnet in einer Werkstatt Formularfelder auf dem Tablet",
      "owners-review": "Team prüft ein Formular auf einer projizierten Fläche",
    },
  },
  en: {
    heading: "For developers, end users, and owners",
    carouselLabel: "Audiences",
    prev: "Previous image",
    next: "Next image",
    pause: "Pause carousel",
    play: "Resume carousel",
    audiences: {
      devs: {
        title: "Developers",
        body: "Instead of coding every form field by field, describe it — and get a validated form. Less custom code, faster changes.",
      },
      users: {
        title: "End users",
        body: "The scenarios ship ready-made forms — from screening and insurance claims to freight, building projects, and vehicle configuration. Test the form and watch JSON update live.",
      },
      owners: {
        title: "Owners of their own dynamic applications",
        body: "Edit schema and layout in the browser — palette, drag & drop, and suggestions for unused fields. Layout, steppers, groups, and labels stay separate from the data model.",
      },
    },
    alts: {
      "devs-coding": "Developer working at two monitors at night",
      "devs-review": "Two developers sketching form fields on a whiteboard",
      "users-laptop": "Person filling out a form on a phone on a tram",
      "users-tablet": "Person filling out a form on a tablet on a park bench",
      "owners-editor": "Owner arranging form fields on a tablet in a workshop",
      "owners-review": "Team reviewing a form on a projected screen",
    },
  },
  fr: {
    heading: "Pour les développeurs, les utilisateurs et les propriétaires",
    carouselLabel: "Publics",
    prev: "Image précédente",
    next: "Image suivante",
    pause: "Mettre le carrousel en pause",
    play: "Reprendre le carrousel",
    audiences: {
      devs: {
        title: "Développeuses et développeurs",
        body: "Au lieu de programmer chaque formulaire champ par champ, décrivez-le — et obtenez un formulaire contrôlé. Moins de code sur mesure, des changements plus rapides.",
      },
      users: {
        title: "Utilisatrices et utilisateurs",
        body: "Les scénarios proposent des formulaires prêts à l’emploi — de la prévention et des sinistres à la logistique, aux projets de construction et au configurateur. Testez le formulaire et suivez le JSON en direct.",
      },
      owners: {
        title: "Propriétaires de leurs propres applications dynamiques",
        body: "Ajustez schéma et disposition dans le navigateur — palette, glisser-déposer et suggestions de champs libres. Disposition, stepper, groupes et libellés restent séparés du modèle de données.",
      },
    },
    alts: {
      "devs-coding": "Développeuse travaillant de nuit devant deux moniteurs",
      "devs-review": "Deux développeurs esquissant des champs de formulaire sur un tableau mural",
      "users-laptop": "Personne remplissant un formulaire sur un téléphone dans un tramway",
      "users-tablet": "Personne remplissant un formulaire sur une tablette sur un banc de parc",
      "owners-editor": "Propriétaire organisant des champs de formulaire sur une tablette dans un atelier",
      "owners-review": "Équipe examinant un formulaire sur un écran projeté",
    },
  },
  it: {
    heading: "Per sviluppatori, utenti e owner",
    carouselLabel: "Destinatari",
    prev: "Immagine precedente",
    next: "Immagine successiva",
    pause: "Metti in pausa il carosello",
    play: "Riprendi il carosello",
    audiences: {
      devs: {
        title: "Sviluppatrici e sviluppatori",
        body: "Invece di programmare ogni modulo campo per campo, descrivetelo — e ottenete un modulo validato. Meno codice su misura, modifiche più rapide.",
      },
      users: {
        title: "Utenti finali",
        body: "Negli scenari trovi moduli pronti — dalla prevenzione e dai sinistri alla logistica, ai progetti edili e al configuratore. Prova il modulo e segui il JSON in tempo reale.",
      },
      owners: {
        title: "Owner delle proprie applicazioni dinamiche",
        body: "Modifica schema e layout nel browser — palette, drag & drop e suggerimenti per campi liberi. Layout, stepper, gruppi ed etichette restano separati dal modello dati.",
      },
    },
    alts: {
      "devs-coding": "Sviluppatrice al lavoro di notte davanti a due monitor",
      "devs-review": "Due sviluppatori disegnano i campi di un modulo su una lavagna a muro",
      "users-laptop": "Persona che compila un modulo sul telefono in tram",
      "users-tablet": "Persona che compila un modulo sul tablet su una panchina",
      "owners-editor": "Owner che dispone i campi di un modulo sul tablet in un laboratorio",
      "owners-review": "Team che esamina un modulo su uno schermo proiettato",
    },
  },
  pl: {
    heading: "Dla deweloperów, użytkowników i właścicieli",
    carouselLabel: "Grupy odbiorców",
    prev: "Poprzednie zdjęcie",
    next: "Następne zdjęcie",
    pause: "Wstrzymaj karuzelę",
    play: "Wznów karuzelę",
    audiences: {
      devs: {
        title: "Programistki i programiści",
        body: "Zamiast programować każdy formularz pole po polu, opisz go — i uzyskaj sprawdzany formularz. Mniej własnego kodu, szybsze zmiany.",
      },
      users: {
        title: "Użytkownicy końcowi",
        body: "W scenariuszach są gotowe formularze — od badań i szkód, przez spedycję i projekty budowlane, po konfigurator pojazdu. Testuj formularz i śledź JSON na żywo.",
      },
      owners: {
        title: "Właściciele własnych dynamicznych aplikacji",
        body: "Dostosuj schemat i układ w przeglądarce — paleta, drag & drop i propozycje wolnych pól. Układ, stepper, grupy i etykiety pozostają osobno od modelu danych.",
      },
    },
    alts: {
      "devs-coding": "Programistka pracująca nocą przy dwóch monitorach",
      "devs-review": "Dwoje programistów szkicujących pola formularza na tablicy ściennej",
      "users-laptop": "Osoba wypełniająca formularz na telefonie w tramwaju",
      "users-tablet": "Osoba wypełniająca formularz na tablecie na parkowej ławce",
      "owners-editor": "Właściciel układający pola formularza na tablecie w warsztacie",
      "owners-review": "Zespół sprawdzający formularz na wyświetlanym ekranie",
    },
  },
  uk: {
    heading: "Для розробників, користувачів і власників",
    carouselLabel: "Аудиторії",
    prev: "Попереднє зображення",
    next: "Наступне зображення",
    pause: "Призупинити карусель",
    play: "Продовжити карусель",
    audiences: {
      devs: {
        title: "Розробниці та розробники",
        body: "Замість програмувати кожну форму поле за полем, опишіть її — і отримайте перевірену форму. Менше власного коду, швидші зміни.",
      },
      users: {
        title: "Кінцеві користувачі",
        body: "У сценаріях є готові форми — від профілактики та страхових заявок до логістики, будівельних проєктів і конфігуратора. Тестуйте форму й стежте за JSON наживо.",
      },
      owners: {
        title: "Власники власних динамічних застосунків",
        body: "Налаштуйте схему та макет у браузері — палітра, drag & drop і підказки вільних полів. Макет, stepper, групи та мітки лишаються окремо від моделі даних.",
      },
    },
    alts: {
      "devs-coding": "Розробниця працює вночі за двома моніторами",
      "devs-review": "Двоє розробників малюють поля форми на настінній дошці",
      "users-laptop": "Людина заповнює форму на телефоні в трамваї",
      "users-tablet": "Людина заповнює форму на планшеті на парковій лаві",
      "owners-editor": "Власниця впорядковує поля форми на планшеті в майстерні",
      "owners-review": "Команда переглядає форму на проєкційному екрані",
    },
  },
  ru: {
    heading: "Для разработчиков, пользователей и владельцев",
    carouselLabel: "Аудитории",
    prev: "Предыдущее изображение",
    next: "Следующее изображение",
    pause: "Приостановить карусель",
    play: "Продолжить карусель",
    audiences: {
      devs: {
        title: "Разработчицы и разработчики",
        body: "Вместо того чтобы программировать каждую форму поле за полем, опишите её — и получите проверяемую форму. Меньше своего кода, быстрее изменения.",
      },
      users: {
        title: "Конечные пользователи",
        body: "В сценариях есть готовые формы — от осмотров и страховых заявок до логистики, строительных проектов и конфигуратора. Тестируйте форму и следите за JSON в реальном времени.",
      },
      owners: {
        title: "Владельцы собственных динамических приложений",
        body: "Настраивайте схему и макет в браузере — палитра, drag & drop и подсказки свободных полей. Макет, stepper, группы и метки остаются отдельно от модели данных.",
      },
    },
    alts: {
      "devs-coding": "Разработчица работает ночью за двумя мониторами",
      "devs-review": "Два разработчика рисуют поля формы на настенной доске",
      "users-laptop": "Человек заполняет форму на телефоне в трамвае",
      "users-tablet": "Человек заполняет форму на планшете на парковой скамейке",
      "owners-editor": "Владелица расставляет поля формы на планшете в мастерской",
      "owners-review": "Команда просматривает форму на проекционном экране",
    },
  },
  zh: {
    heading: "面向开发者、最终用户与应用负责人",
    carouselLabel: "目标人群",
    prev: "上一张图片",
    next: "下一张图片",
    pause: "暂停轮播",
    play: "继续轮播",
    audiences: {
      devs: {
        title: "开发者",
        body: "不必逐个字段手写表单：描述即可得到可校验的表单。更少定制代码，更快调整。",
      },
      users: {
        title: "最终用户",
        body: "场景中提供现成表单 — 从体检与理赔，到物流、建筑项目再到车辆配置。测试表单，实时查看 JSON。",
      },
      owners: {
        title: "自有动态应用的负责人",
        body: "在浏览器中调整 Schema 与布局 — 面板、拖放，以及未使用字段的建议。布局、步骤条、分组与标签与数据模型分离。",
      },
    },
    alts: {
      "devs-coding": "开发者夜间在两台显示器前工作",
      "devs-review": "两位开发者在墙板上勾画表单字段",
      "users-laptop": "有人在电车上用手机填写表单",
      "users-tablet": "有人在公园长椅上用平板填写表单",
      "owners-editor": "负责人在工坊里用平板排列字段",
      "owners-review": "团队在投影屏幕上查看表单",
    },
  },
  ja: {
    heading: "開発者、エンドユーザー、オーナー向け",
    carouselLabel: "対象",
    prev: "前の画像",
    next: "次の画像",
    pause: "カルーセルを一時停止",
    play: "カルーセルを再開",
    audiences: {
      devs: {
        title: "開発者",
        body: "項目ごとに手書きする代わりにフォームを記述すれば、検証付きフォームが得られます。独自コードを減らし、変更を速く。",
      },
      users: {
        title: "エンドユーザー",
        body: "シナリオには完成済みフォームがあります — 健診や保険請求から物流、建築プロジェクト、車両コンフィギュレーターまで。フォームを試し、JSON をライブで確認。",
      },
      owners: {
        title: "自前の動的アプリケーションのオーナー",
        body: "ブラウザでスキーマとレイアウトを調整 — パレット、ドラッグ＆ドロップ、未使用フィールドの提案。レイアウト、ステッパー、グループ、ラベルはデータモデルとは分離します。",
      },
    },
    alts: {
      "devs-coding": "夜に2台のモニターで作業する開発者",
      "devs-review": "壁のボードにフォーム項目を描く二人の開発者",
      "users-laptop": "路面電車でスマートフォンのフォームに入力する人",
      "users-tablet": "公園のベンチでタブレットのフォームに入力する人",
      "owners-editor": "工房でタブレットのフォーム項目を並べるオーナー",
      "owners-review": "投影スクリーンでフォームを確認するチーム",
    },
  },
};

export function getStartedAudiencesFor(locale: AppLocale): GetStartedAudienceContent {
  const localized = copy[locale];
  const audienceIds: GetStartedAudienceId[] = ["devs", "users", "owners"];
  return {
    audiencesHeading: localized.heading,
    carouselLabel: localized.carouselLabel,
    carouselPrev: localized.prev,
    carouselNext: localized.next,
    carouselPause: localized.pause,
    carouselPlay: localized.play,
    audiences: audienceIds.map((id) => ({
      id,
      title: localized.audiences[id].title,
      body: localized.audiences[id].body,
      href: audienceHrefs[id],
    })),
    slides: slideOrder.map((slide) => ({
      ...slide,
      alt: localized.alts[slide.id],
    })),
  };
}
