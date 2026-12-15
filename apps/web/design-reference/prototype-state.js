
const SEEK = ["сооснователя","команду в проект","стажировку","ментора","хакатон-тиму","учиться вместе","фидбек по проекту","общение по интересам"];
const OFFER = ["стать сооснователем","войти в команду","реферал на стажировку","быть ментором","собрать хакатон-тиму","учиться вместе","дать фидбек","просто пообщаться"];
const UNIS = ["ВШЭ","МГУ","МФТИ","ИТМО","МГТУ им. Баумана","СПбГУ","РАНХиГС","НИТУ МИСИС"];
const PROGS = {
  "ВШЭ":["ПМИ","Дизайн","Медиакоммуникации","Экономика","Юриспруденция","Городское планирование"],
  "МГУ":["Экономика","Физика","Биоинформатика","Журналистика"],
  "МФТИ":["Прикладная математика","Прикладная физика","Биотех"],
  "ИТМО":["Программная инженерия","ПМИ","Геймдев","Фотоника"],
  "МГТУ им. Баумана":["Робототехника","Космонавтика","Информатика"],
  "СПбГУ":["Матобеспечение","Социология","Востоковедение"],
  "РАНХиГС":["Юриспруденция","ГМУ","Реклама и PR"],
  "НИТУ МИСИС":["Материаловедение","Информатика","Металлургия"]
};
const CAMPUS = { "ВШЭ":["Покровка","Мясницкая","Шаболовка","Хитровка"], "ИТМО":["Кронверкский","Ломоносова"], "МГУ":["ГЗ","Шуваловский"] };
const COURSES = ["1","2","3","4","5","6","выпускник"];
const INTERESTS = ["ML","стартапы","дизайн","музыка","кино","спорт","шахматы","литература","робототехника","финансы","экология","фотография","геймдев","урбанистика","волонтёрство","подкасты"];
const SKILLS = ["Python","Figma","React","After Effects","Excel","SQL","Unity","копирайтинг","публичные выступления","монтаж","3D","английский C1"];

const PEOPLE = [
  {id:1,name:"Аня",uni:"ВШЭ",program:"Дизайн",campus:"Покровка",course:"3",interests:["дизайн","фотография","зины"],skills:["Figma","After Effects"],seek:[1,6],offer:[3,6],about:"Делаю визуал для студенческих проектов: афиши, лендинги, печать. Люблю плотную типографику и дедлайны, которые не сдвигают.",working:"зин про кампусные подвалы",links:["behance.net/anya"],tg:"@anya_ui"},
  {id:2,name:"Тимур",uni:"МФТИ",program:"Прикладная математика",campus:"",course:"4",interests:["ML","робототехника","шахматы"],skills:["Python","SQL"],seek:[0,4],offer:[1,3],about:"Пишу пайплайны на Python, второй год в лаборатории. Ищу тех, кто доводит проект до демо, а не до слайдов.",working:"классификатор для лабы",links:["github.com/timur"],tg:"@timmath"},
  {id:3,name:"Лиза",uni:"ВШЭ",program:"Медиакоммуникации",campus:"Хитровка",course:"2",interests:["кино","подкасты","литература"],skills:["копирайтинг","монтаж"],seek:[2,7],offer:[6,4],about:"Пишу и монтирую. Веду подкаст про то, как студенты выживают в Москве, вышло 11 выпусков.",working:"сезон подкаста",links:[],tg:"@liza_media"},
  {id:4,name:"Марк",uni:"ИТМО",program:"Программная инженерия",campus:"Кронверкский",course:"5",interests:["геймдев","музыка"],skills:["Unity","React"],seek:[1,5],offer:[4,5],about:"Делаю маленькие игры на Unity, две в стиме. Хочу собрать команду на джем и не тащить всё одному.",working:"платформер про метро",links:["itch.io/mark"],tg:""},
  {id:5,name:"Даша",uni:"МГУ",program:"Экономика",campus:"ГЗ",course:"1",interests:["финансы","стартапы","спорт"],skills:["Excel","английский C1"],seek:[3,5],offer:[6,7],about:"Первый курс, разбираюсь, куда идти: финансы или продукт. Готова считать модели за компанию и опыт.",working:"",links:[],tg:"@dasha_e"},
  {id:6,name:"Артём",uni:"МГТУ им. Баумана",program:"Робототехника",campus:"",course:"3",interests:["робототехника","3D","музыка"],skills:["3D","Python"],seek:[4,6],offer:[1,5],about:"Печатаю и собираю железо, был на четырёх хакатонах. Могу закрыть прототип, если есть кто-то по софту.",working:"манипулятор на сервах",links:[],tg:"@artem_rb"},
  {id:7,name:"Соня",uni:"РАНХиГС",program:"Юриспруденция",campus:"",course:"3",interests:["урбанистика","волонтёрство","литература"],skills:["публичные выступления","копирайтинг"],seek:[6,7],offer:[3,7],about:"Занимаюсь городскими инициативами и юридической клиникой. Умею собрать людей и объяснить сложное простым языком.",working:"гид по студсоветам",links:["t.me/sonya_notes"],tg:"@sonya_law"},
  {id:8,name:"Кай",uni:"ИТМО",program:"ПМИ",campus:"Ломоносова",course:"2",interests:["ML","стартапы","геймдев"],skills:["Python","React"],seek:[0,1],offer:[5,6],about:"Второй курс, пилю пет-проекты быстрее, чем закрываю лабы. Ищу тех, с кем можно собрать что-то за две недели.",working:"бот для расписания",links:["github.com/kai"],tg:"@kai_dev"}
];
const MUTUAL = [2,5,8];

const ME_START = {name:"Кирилл",uni:"",program:"",campus:"",course:"",interests:[],skills:[],seek:[],offer:[],about:"",working:"",links:[""]};
const ME_DEMO = {name:"Кирилл",uni:"ВШЭ",program:"ПМИ",campus:"Покровка",course:"3",interests:["ML","стартапы","музыка"],skills:["Python","React"],seek:[1,4,6],offer:[1,5,6],about:"Третий курс ПМИ. Пишу на Python и React, второй год в студенческом хакатон-движе. Ищу команду, где не надо объяснять, зачем коммитить каждый день.",working:"трекер привычек для кампуса",links:["github.com/kirill"]};

class Component extends DCLogic {
  state = {
    screen: null, step: 0, mode: null, seen: 0,
    liked: [], skipped: [], blocked: [],
    me: ME_START, dictQuery: "", q: "",
    openId: null, menuOpen: false, filtersOpen: false,
    filters: {uni:[],program:[],campus:[],course:[],interests:[],skills:[],seek:[],offer:[]},
    match: null, hidden: false, toast: null
  };

  scr() { return this.state.screen || this.props.startScreen || "onboarding"; }
  md() { return this.state.mode || this.props.defaultMode || "feed"; }
  flash(t) {
    clearTimeout(this._t);
    this.setState({toast:t});
    this._t = setTimeout(() => this.setState({toast:null}), 2600);
  }
  componentWillUnmount() { clearTimeout(this._t); }
  go(screen, extra) { this.setState(Object.assign({screen, menuOpen:false}, extra || {})); }
  toggle(field, val, max) {
    this.setState(s => {
      const arr = (s.me[field] || []).slice();
      const i = arr.indexOf(val);
      if (i >= 0) arr.splice(i, 1);
      else if (!max || arr.length < max) arr.push(val);
      else return null;
      return {me: Object.assign({}, s.me, {[field]: arr})};
    });
  }
  toggleFilter(field, val) {
    this.setState(s => {
      const arr = s.filters[field].slice();
      const i = arr.indexOf(val);
      if (i >= 0) arr.splice(i, 1); else arr.push(val);
      return {filters: Object.assign({}, s.filters, {[field]: arr})};
    });
  }
  setMe(k, v) { this.setState(s => ({me: Object.assign({}, s.me, {[k]: v})})); }

  cardOf(p) {
    const me = this.state.me;
    const mo = me.offer || [], ms = me.seek || [];
    const seekHot = p.seek.filter(i => mo.indexOf(i) >= 0).map(i => SEEK[i]);
    const seekCold = p.seek.filter(i => mo.indexOf(i) < 0).map(i => SEEK[i]);
    const offerHot = p.offer.filter(i => ms.indexOf(i) >= 0).map(i => OFFER[i]);
    const offerCold = p.offer.filter(i => ms.indexOf(i) < 0).map(i => OFFER[i]);
    const n = seekHot.length + offerHot.length;
    const word = n === 1 ? "совпадение" : (n < 5 ? "совпадения" : "совпадений");
    const badges = this.props.showMatchBadges !== false;
    return Object.assign({}, p, {
      initial: p.name.charAt(0),
      meta: p.uni + " · " + p.program + (p.campus ? " · " + p.campus : ""),
      metaShort: p.uni + " · " + p.program,
      courseLabel: p.course === "выпускник" ? "выпускник" : p.course + " курс",
      seekHot: badges ? seekHot : [], seekCold: badges ? seekCold : p.seek.map(i => SEEK[i]),
      offerHot: badges ? offerHot : [], offerCold: badges ? offerCold : p.offer.map(i => OFFER[i]),
      hasMatch: badges && n > 0, matchLabel: n + " " + word, matchShort: n + " ×",
      hasSeekHot: seekHot.length > 0, hasOfferHot: offerHot.length > 0,
      seekHotLine: seekHot.join(", "), offerHotLine: offerHot.join(", "),
      matchLine: offerHot.length ? "Он может: " + offerHot.join(", ") + "." : "Вы ищете похожее.",
      hasTg: !!p.tg, noTg: !p.tg, hasLinks: p.links.length > 0,
      hotTags: badges && n > 0 ? [seekHot[0] || offerHot[0]] : [],
      seekTopHot: seekHot.slice(0, 1), seekTopCold: seekHot.length ? [] : p.seek.slice(0, 1).map(i => SEEK[i]),
      offerTopHot: offerHot.slice(0, 1), offerTopCold: offerHot.length ? [] : p.offer.slice(0, 1).map(i => OFFER[i]),
      matchCount: n, uniCourse: p.uni + " · " + (p.course === "выпускник" ? "выпускник" : p.course + " курс"),
      topicsLine: p.interests.concat(p.skills).join(" · "),
      nowLine: [p.working].concat(p.links).filter(Boolean).join(" · "),
      hasNow: !!(p.working || p.links.length),
      matchPair: offerHot.length ? "он тебе — " + offerHot[0] : (seekHot.length ? "ты ему — " + seekHot[0] : ""),
      coldTags: p.interests.slice(0, 2)
    });
  }

  visible() {
    const st = this.state;
    return PEOPLE.filter(p => st.blocked.indexOf(p.id) < 0);
  }

  chip(field, val, max) {
    const arr = this.state.me[field] || [];
    const on = arr.indexOf(val) >= 0;
    return {label: val, on, off: !on, toggle: () => this.toggle(field, val, max)};
  }
  idxChip(field, i, dict) {
    const arr = this.state.me[field] || [];
    const on = arr.indexOf(i) >= 0;
    return {label: dict[i], on, off: !on, toggle: () => this.toggle(field, i)};
  }
  fchip(field, val) {
    const on = this.state.filters[field].indexOf(val) >= 0;
    return {label: val, on, off: !on, toggle: () => this.toggleFilter(field, val)};
  }

  renderVals() {
    const st = this.state, me = st.me, screen = this.scr(), mode = this.md();
    const step = st.step;
    const isOnb = screen === "onboarding", isCat = screen === "catalog";
    const isFeed = isCat && mode === "feed", isList = isCat && mode === "list";
    const v = this.visible();

    // onboarding config
    const uniRows = UNIS.filter(u => u.toLowerCase().indexOf(st.dictQuery.toLowerCase()) >= 0)
      .map(u => ({label: u, on: me.uni === u, off: me.uni !== u, pick: () => this.setState(s => ({me: Object.assign({}, s.me, {uni: u, program: "", campus: ""}), dictQuery: ""}))}));
    const progRows = (PROGS[me.uni] || []).filter(p => p.toLowerCase().indexOf(st.dictQuery.toLowerCase()) >= 0)
      .map(p => ({label: p, on: me.program === p, off: me.program !== p, pick: () => this.setMe("program", p)}));
    const campRows = (CAMPUS[me.uni] || []).map(c => ({label: c, on: me.campus === c, off: me.campus !== c, pick: () => this.setMe("campus", me.campus === c ? "" : c)}));
    const courseRows = COURSES.map(c => ({label: c === "выпускник" ? "Выпускник" : c + " курс", on: me.course === c, off: me.course !== c, pick: () => this.setMe("course", c)}));

    const ONB = [
      {kicker: "gaz · для своих на кампусе", title: "Найди своих за один тап", sub: "Каталог студентов, открытый целиком. Никаких лимитов, гейтов и лишних анкет.", next: "Погнали"},
      {kicker: "Шаг 1 из 8", title: "Где ты учишься?", sub: "Список закрытый — если вуза нет, напиши админам.", next: "Дальше"},
      {kicker: "Шаг 2 из 8", title: "Направление и кампус", sub: "Кампус — по желанию.", next: "Дальше"},
      {kicker: "Шаг 3 из 8", title: "Какой у тебя курс?", sub: "", next: "Дальше"},
      {kicker: "Шаг 4 из 8", title: "Как тебя звать?", sub: "", next: "Дальше"},
      {kicker: "Шаг 5 из 8", title: "Чем увлекаешься?", sub: "Интересы — обязательно, навыки — если хочешь.", next: "Дальше"},
      {kicker: "Шаг 6 из 8", title: "Что ищу ↔ чем могу помочь", sub: "Это ядро gaz: по этой паре другие видят, где вы пересекаетесь.", next: "Дальше"},
      {kicker: "Шаг 7 из 8", title: "Пара слов о себе", sub: "Без резюме. Как рассказал бы в курилке.", next: "Дальше"},
      {kicker: "Готово", title: "Всё, ты в каталоге", sub: "", next: "В каталог"}
    ];
    const cfg = ONB[step] || ONB[0];
    const need = [
      true,
      !!me.uni,
      !!me.program,
      !!me.course,
      !!(me.name || "").trim(),
      (me.interests || []).length >= 1,
      (me.seek || []).length >= 1,
      (me.about || "").trim().length > 0,
      true
    ];
    const blocked = [
      "", "Выбери вуз", "Выбери направление", "Выбери курс", "Впиши имя",
      "Выбери хотя бы 1 интерес", "Выбери, что ищешь", "Заполни «о себе»", ""
    ];

    let chipGroups = [];
    if (step === 5) chipGroups = [
      {title: "Интересы", hint: (me.interests || []).length + " / 8", chips: INTERESTS.map(i => this.chip("interests", i, 8))},
      {title: "Навыки", hint: "опционально", chips: SKILLS.map(i => this.chip("skills", i))}
    ];
    if (step === 6) chipGroups = [
      {title: "Что ищу", hint: "обязательно", chips: SEEK.map((_, i) => this.idxChip("seek", i, SEEK))},
      {title: "Чем могу помочь", hint: "опционально", chips: OFFER.map((_, i) => this.idxChip("offer", i, OFFER))}
    ];

    let rows = [];
    if (step === 1) rows = uniRows;
    if (step === 2) rows = progRows.concat(campRows);
    if (step === 3) rows = courseRows;

    const nextStep = () => {
      if (step >= 8) { this.setState({screen: "catalog", step: 0}); this.flash("Профиль создан. Каталог открыт целиком."); return; }
      this.setState({step: step + 1, dictQuery: ""});
    };
    const backStep = () => {
      if (isOnb) { if (step > 0) this.setState({step: step - 1, dictQuery: ""}); return; }
      if (st.openId) { this.setState({openId: null, menuOpen: false}); return; }
      if (screen === "edit") { this.go("profile"); return; }
      this.go("catalog");
    };

    // catalog
    const feedList = v.filter(p => st.skipped.indexOf(p.id) < 0);
    const feed = feedList.map((p, i) => {
      const c = this.cardOf(p);
      c.isFirst = i === 0;
      c.like = () => {
        if (MUTUAL.indexOf(p.id) >= 0) this.setState(s => ({liked: s.liked.concat([p.id]), match: p}));
        else { this.setState(s => ({liked: s.liked.concat([p.id])})); this.flash("Лайк улетел. Если ответит взаимно — покажем."); }
      };
      c.skip = () => { this.setState(s => ({skipped: s.skipped.concat([p.id])})); };
      c.write = () => this.flash("Открывается чат Telegram с " + p.tg);
      c.open = () => this.setState({openId: p.id});
      return c;
    });

    const f = st.filters;
    const inF = (arr, val) => arr.length === 0 || arr.indexOf(val) >= 0;
    const someF = (arr, vals) => arr.length === 0 || arr.some(x => vals.indexOf(x) >= 0);
    const query = st.q.trim().toLowerCase();
    const listRaw = v.filter(p =>
      inF(f.uni, p.uni) && inF(f.program, p.program) && inF(f.campus, p.campus) && inF(f.course, p.course) &&
      someF(f.interests, p.interests) && someF(f.skills, p.skills) &&
      someF(f.seek, p.seek.map(i => SEEK[i])) && someF(f.offer, p.offer.map(i => OFFER[i])) &&
      (!query || p.name.toLowerCase().indexOf(query) >= 0 || p.about.toLowerCase().indexOf(query) >= 0)
    );
    const list = listRaw.map(p => {
      const c = this.cardOf(p);
      c.open = () => this.setState({openId: p.id});
      c.write = () => this.flash("Открывается чат Telegram с " + p.tg);
      return c;
    });

    const filterCount = Object.keys(f).reduce((n, k) => n + f[k].length, 0);
    const progUniverse = f.uni.length ? f.uni.reduce((a, u) => a.concat(PROGS[u] || []), []) : Object.keys(PROGS).reduce((a, u) => a.concat(PROGS[u]), []);
    const campUniverse = Object.keys(CAMPUS).reduce((a, u) => a.concat(CAMPUS[u]), []);
    const filterGroups = [
      {title: "Вуз", chips: UNIS.map(x => this.fchip("uni", x))},
      {title: "Направление", chips: progUniverse.filter((x, i, a) => a.indexOf(x) === i).map(x => this.fchip("program", x))},
      {title: "Кампус", chips: campUniverse.map(x => this.fchip("campus", x))},
      {title: "Курс", chips: COURSES.map(x => this.fchip("course", x))},
      {title: "Интересы", chips: INTERESTS.map(x => this.fchip("interests", x))},
      {title: "Навыки", chips: SKILLS.map(x => this.fchip("skills", x))},
      {title: "Что ищет", chips: SEEK.map(x => this.fchip("seek", x))},
      {title: "Чем может помочь", chips: OFFER.map(x => this.fchip("offer", x))}
    ];

    const openP = st.openId ? PEOPLE.filter(p => p.id === st.openId)[0] : null;
    const card = openP ? this.cardOf(openP) : {seekHot: [], seekCold: [], offerHot: [], offerCold: [], interests: [], skills: [], links: []};

    const meCard = this.cardOf(Object.assign({}, ME_DEMO, me, {
      seek: me.seek && me.seek.length ? me.seek : ME_DEMO.seek,
      offer: me.offer && me.offer.length ? me.offer : ME_DEMO.offer,
      interests: me.interests && me.interests.length ? me.interests : ME_DEMO.interests,
      skills: me.skills && me.skills.length ? me.skills : ME_DEMO.skills,
      about: me.about || ME_DEMO.about, links: [], tg: "@me", id: 0
    }));
    meCard.seek = (me.seek && me.seek.length ? me.seek : ME_DEMO.seek).map(i => SEEK[i]);
    meCard.offer = (me.offer && me.offer.length ? me.offer : ME_DEMO.offer).map(i => OFFER[i]);

    const navDefs = [
      {label: "Онбординг", test: isOnb && step === 0, act: () => this.setState({screen: "onboarding", step: 0, me: ME_START})},
      {label: "Шаг: вуз", test: isOnb && step === 1, act: () => this.setState({screen: "onboarding", step: 1})},
      {label: "Шаг: пара «ищу/могу»", test: isOnb && step === 6, act: () => this.setState({screen: "onboarding", step: 6, me: Object.assign({}, ME_DEMO, {seek: [], offer: []})})},
      {label: "Шаг: о себе", test: isOnb && step === 7, act: () => this.setState({screen: "onboarding", step: 7, me: Object.assign({}, ME_DEMO, {about: ""})})},
      {label: "Готово", test: isOnb && step === 8, act: () => this.setState({screen: "onboarding", step: 8, me: ME_DEMO})},
      {label: "Лента", test: isFeed && !st.openId && !st.match, act: () => this.setState({screen: "catalog", mode: "feed", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, openId: null, match: null, filtersOpen: false})},
      {label: "Список + фильтры", test: isList && !st.openId && !st.match, act: () => this.setState({screen: "catalog", mode: "list", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, openId: null, match: null, filtersOpen: false})},
      {label: "Полная карточка", test: !!st.openId, act: () => this.setState({screen: "catalog", mode: "list", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, openId: 1, match: null, filtersOpen: false})},
      {label: "Мэтч", test: !!st.match, act: () => this.setState({screen: "catalog", mode: "feed", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, match: PEOPLE[7], openId: null, filtersOpen: false})},
      {label: "Мой профиль", test: screen === "profile", act: () => this.setState({screen: "profile", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, openId: null, match: null})},
      {label: "Редактирование", test: screen === "edit", act: () => this.setState({screen: "edit", me: (me.uni && (me.seek || []).length && (me.about || "").trim()) ? me : ME_DEMO, openId: null, match: null})}
    ];

    const aboutLen = (me.about || "").length;

    return {
      nav: navDefs.map(n => ({label: n.label, on: n.test, off: !n.test, go: n.act})),
      headerNote: isOnb ? "" : (isFeed ? "лента" : (isList ? "каталог" : (screen === "profile" ? "профиль" : ""))),
      showBack: isOnb ? step > 0 : (screen === "edit" || !!st.openId),
      back: backStep,
      isOnb, notOnb: !isOnb, isCat, isFeed, isList,
      isProf: screen === "profile" && !st.openId,
      isEdit: screen === "edit",
      showTabs: isCat || screen === "profile" || screen === "edit",
      tabs: [
        {label: "Каталог", on: isCat, off: !isCat, go: () => this.setState({screen: "catalog", openId: null})},
        {label: "Профиль", on: screen === "profile" || screen === "edit", off: !(screen === "profile" || screen === "edit"), go: () => this.setState({screen: "profile", openId: null})}
      ],
      modes: [
        {label: "Лента", on: mode === "feed", off: mode !== "feed", go: () => this.setState({mode: "feed"})},
        {label: "Список", on: mode === "list", off: mode !== "list", go: () => this.setState({mode: "list"})}
      ],

      segs: ONB.map((_, i) => ({on: i <= step, off: i > step})),
      onbKicker: cfg.kicker, onbTitle: cfg.title, onbSub: cfg.sub,
      isS0: step === 0, isS4: step === 4, isS7: step === 7, isS8: step === 8,
      welcomeBullets: [
        {n: "1", t: "Каталог открыт целиком", d: "Видно всех сразу — свайпы не обязательны."},
        {n: "2", t: "Пара «ищу ↔ могу»", d: "Подсветим, где вы пересекаетесь."},
        {n: "3", t: "Один тап до чата", d: "Кнопка ведёт прямо в личку Telegram."}
      ],
      hasSearch: step === 1 || step === 2,
      hasRows: rows.length > 0 || step === 1 || step === 2 || step === 3,
      rows, rowsEmpty: rows.length === 0,
      hasChips: chipGroups.length > 0, chipGroups,
      dictQuery: st.dictQuery,
      setDictQuery: e => this.setState({dictQuery: e.target.value}),
      me, setName: e => this.setMe("name", e.target.value),
      setAbout: e => this.setMe("about", e.target.value.slice(0, 300)),
      setWorking: e => this.setMe("working", e.target.value.slice(0, 120)),
      aboutCount: aboutLen + " / 300",
      workCount: (me.working || "").length + " / 120",
      linkFields: (me.links || [""]).map((l, i) => ({
        value: l, ph: i === 0 ? "github.com/ты" : "ещё ссылка",
        set: e => this.setState(s => { const a = (s.me.links || [""]).slice(); a[i] = e.target.value; return {me: Object.assign({}, s.me, {links: a})}; })
      })),
      canAddLink: (me.links || [""]).length < 3,
      addLink: () => this.setState(s => ({me: Object.assign({}, s.me, {links: (s.me.links || [""]).concat([""])})})),
      meSeekLine: (me.seek && me.seek.length ? me.seek : ME_DEMO.seek).map(i => SEEK[i]).join(", "),
      meOfferLine: (me.offer && me.offer.length ? me.offer : ME_DEMO.offer).map(i => OFFER[i]).join(", ") || "—",
      canGoBack: isOnb && step > 0,
      canNext: !!need[step], cantNext: !need[step],
      nextLabel: cfg.next, blockedLabel: blocked[step] || "Заполни поле",
      next: nextStep,

      feed, feedEmpty: feed.length === 0,
      resetSkipped: () => this.setState({skipped: []}),
      list, listEmpty: list.length === 0,
      q: st.q, setQ: e => this.setState({q: e.target.value}),
      filtersOpen: st.filtersOpen,
      openFilters: () => this.setState({filtersOpen: true}),
      closeFilters: () => this.setState({filtersOpen: false}),
      filterGroups, filterCount, hasFilters: filterCount > 0,
      showCountLabel: listRaw.length ? "Показать " + listRaw.length : "Никого не нашлось",
      resetFilters: () => this.setState({filters: {uni: [], program: [], campus: [], course: [], interests: [], skills: [], seek: [], offer: []}, q: ""}),

      showCard: !!st.openId, card,
      overlayStyle: {position: "absolute", inset: 0, zIndex: 6, background: "#fff", display: "flex", flexDirection: "column", animation: "fu .2s ease-out both"},
      closeCard: () => this.setState({openId: null, menuOpen: false}),
      menuOpen: st.menuOpen,
      toggleMenu: () => this.setState(s => ({menuOpen: !s.menuOpen})),
      report: () => { this.setState({menuOpen: false}); this.flash("Жалоба ушла модераторам."); },
      block: () => { this.setState(s => ({blocked: s.blocked.concat([s.openId]), openId: null, menuOpen: false})); this.flash("Заблокирован. Вы больше не увидите друг друга."); },
      writeCard: () => this.flash("Открывается чат Telegram с " + card.tg),
      likeCard: () => {
        if (MUTUAL.indexOf(card.id) >= 0) this.setState({match: openP, openId: null});
        else { this.setState({openId: null}); this.flash("Лайк улетел."); }
      },
      skipCard: () => { this.setState(s => ({skipped: s.skipped.concat([s.openId]), openId: null})); },

      matchOpen: !!st.match, matchP: st.match ? this.cardOf(st.match) : {},
      closeMatch: () => this.setState({match: null}),
      writeMatch: () => { const m = st.match; this.setState({match: null}); this.flash("Открывается чат Telegram с " + (m ? m.tg : "")); },

      meCard, hidden: st.hidden, notHidden: !st.hidden,
      hideLabel: st.hidden ? "Показать в каталоге" : "Скрыть профиль",
      toggleHidden: () => { this.setState(s => ({hidden: !s.hidden})); this.flash(st.hidden ? "Профиль снова в каталоге." : "Профиль скрыт. Данные сохранены."); },
      deleteProfile: () => { this.setState({screen: "onboarding", step: 0, me: ME_START, liked: [], skipped: [], hidden: false}); this.flash("Профиль удалён. Ты снова новичок."); },
      goEdit: () => this.go("edit"),
      goProfile: () => { this.go("profile"); this.flash("Сохранено."); },
      editRows: [
        {label: "Вуз", value: me.uni || ME_DEMO.uni, go: () => this.setState({screen: "onboarding", step: 1})},
        {label: "Направление · кампус", value: (me.program || ME_DEMO.program) + " · " + (me.campus || ME_DEMO.campus), go: () => this.setState({screen: "onboarding", step: 2})},
        {label: "Курс", value: (me.course || ME_DEMO.course) + " курс", go: () => this.setState({screen: "onboarding", step: 3})},
        {label: "Интересы и навыки", value: (me.interests && me.interests.length ? me.interests : ME_DEMO.interests).join(", "), go: () => this.setState({screen: "onboarding", step: 5})},
        {label: "Что ищу · чем могу", value: (me.seek && me.seek.length ? me.seek : ME_DEMO.seek).length + " + " + (me.offer && me.offer.length ? me.offer : ME_DEMO.offer).length + " тегов", go: () => this.setState({screen: "onboarding", step: 6})}
      ],
      toast: st.toast
    };
  }
}
