const app = document.getElementById('app');
const KEY = 'stop-alayaq-progress', SKEY = 'stop-alayaq-settings';
const ICON = { call: '📞', sms: '✉️', chat: '💬' };
const UI = {
  ru: {
    tagline: 'Тренажёр: научитесь распознавать мошенников, пока это безопасно.',
    rulesTitle: 'Три золотых правила',
    rules: ['🔒 <b>Код из СМС нельзя говорить никому</b> — даже «банку» и «полиции».',
      '📞 Звонят «из банка»? <b>Положите трубку и перезвоните сами</b> по номеру на обратной стороне карты.',
      '⏱️ <b>Торопят и пугают</b> — это почти наверняка мошенник.'],
    level: 'Ваша защищённость', situations: 'Ситуации', done: 'пройдено', retry: 'попробуйте ещё раз',
    reset: 'Сбросить прогресс', resetQ: 'Сбросить весь прогресс?',
    install: 'Чтобы установить: меню браузера → «Добавить на главный экран». Все банки, имена и номера в тренажёре вымышлены.',
    big: '👓 Крупный шрифт и озвучка', other: 'Қазақша', speechNote: '',
    kind: { call: 'Входящий звонок', sms: 'СМС', chat: 'Мессенджер' },
    listen: '🔊 Прослушать ещё раз', ok: '✅ Вы защитились!', bad: '⚠️ Вас обманули',
    review: 'Разбор разговора', flags: 'Признаки обмана', goodFlags: 'Почему это не обман',
    again: 'Пройти ещё раз', back: 'К списку ситуаций', loadErr: 'Не удалось загрузить сценарии. Проверьте интернет и обновите страницу.'
  },
  kk: {
    tagline: 'Жаттықтырғыш: алаяқтарды қауіпсіз жағдайда тануды үйреніңіз.',
    rulesTitle: 'Үш алтын ереже',
    rules: ['🔒 <b>СМС-тегі кодты ешкімге айтуға болмайды</b> — тіпті «банкке» де, «полицияға» да.',
      '📞 «Банктен» қоңырау шалды ма? <b>Тұтқаны қойып, өзіңіз хабарласыңыз</b> — картаның артындағы нөмір бойынша.',
      '⏱️ <b>Асықтырып, қорқытса</b> — бұл алаяқ болуы әбден мүмкін.'],
    level: 'Сіздің қорғалу деңгейіңіз', situations: 'Жағдайлар', done: 'өтілді', retry: 'қайталап көріңіз',
    reset: 'Прогресті тазарту', resetQ: 'Бүкіл прогресті тазарту керек пе?',
    install: 'Орнату үшін: браузер мәзірі → «Басты экранға қосу». Жаттықтырғыштағы барлық банктер, есімдер мен нөмірлер ойдан алынған.',
    big: '👓 Үлкен қаріп және дыбыстау', other: 'Русский',
    speechNote: 'Телефонда қазақ дауысы болмаса, мәтін орыс дауысымен оқылады.',
    kind: { call: 'Кіріс қоңырау', sms: 'СМС', chat: 'Мессенджер' },
    listen: '🔊 Қайта тыңдау', ok: '✅ Сіз қорғандыңыз!', bad: '⚠️ Сізді алдап кетті',
    review: 'Әңгімені талдау', flags: 'Алдау белгілері', goodFlags: 'Неліктен бұл алдау емес',
    again: 'Қайта өту', back: 'Жағдайлар тізіміне', loadErr: 'Сценарийлер жүктелмеді. Интернетті тексеріп, бетті жаңартыңыз.'
  }
};
let scenarios = [];
let progress = JSON.parse(localStorage.getItem(KEY) || '{}');
const settings = { lang: navigator.language.startsWith('kk') ? 'kk' : 'ru', big: false, ...JSON.parse(localStorage.getItem(SKEY) || '{}') };
let screen = () => home();

const T = () => UI[settings.lang];
const tr = x => typeof x === 'string' ? x : x[settings.lang] || x.ru;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

function applySettings() {
  localStorage.setItem(SKEY, JSON.stringify(settings));
  document.documentElement.lang = settings.lang;
  document.body.classList.toggle('big', settings.big);
}

// shortcut: Kazakh voices are missing on many phones; we fall back to a Russian voice reading the Kazakh text.
function speak(lines) {
  if (!settings.big || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const voices = speechSynthesis.getVoices();
  const voice = voices.find(v => v.lang.toLowerCase().startsWith(settings.lang)) || voices.find(v => v.lang.toLowerCase().startsWith('ru'));
  for (const text of lines) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : settings.lang === 'kk' ? 'kk-KZ' : 'ru-RU';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    speechSynthesis.speak(u);
  }
}

function highlight(text, flags) {
  let html = esc(text);
  for (const f of flags) html = html.split(esc(tr(f.phrase))).join(`<mark class="${f.good ? 'good' : ''}">${esc(tr(f.phrase))}</mark>`);
  return html;
}

function topbar() {
  const bar = el(`<div class="top">
    <button class="toggle" id="lang">${T().other}</button>
    <button class="toggle" id="big" aria-pressed="${settings.big}">${T().big}${settings.big ? ' ✓' : ''}</button>
  </div>`);
  bar.querySelector('#lang').onclick = () => { settings.lang = settings.lang === 'ru' ? 'kk' : 'ru'; applySettings(); speechSynthesis?.cancel(); screen(); };
  bar.querySelector('#big').onclick = () => { settings.big = !settings.big; applySettings(); if (!settings.big) speechSynthesis?.cancel(); screen(); };
  return bar;
}

function home() {
  screen = home;
  const t = T();
  const done = scenarios.filter(s => progress[s.id] === 'win').length;
  const pct = scenarios.length ? Math.round(done / scenarios.length * 100) : 0;
  app.innerHTML = `
    <h1>Стоп, алаяқ!</h1>
    <p class="muted">${t.tagline}</p>
    ${settings.big && t.speechNote ? `<p class="muted">${t.speechNote}</p>` : ''}
    <h2>${t.rulesTitle}</h2>
    <ol class="rules">${t.rules.map(r => `<li>${r}</li>`).join('')}</ol>
    <h2>${t.level}: ${pct}%</h2>
    <div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
    <h2>${t.situations}</h2>
    <div class="list"></div>
    <div class="row"><button class="btn ghost" id="reset">${t.reset}</button></div>
    <p class="muted" style="margin-top:16px">${t.install}</p>`;
  app.prepend(topbar());
  const list = app.querySelector('.list');
  for (const s of scenarios) {
    const st = progress[s.id] === 'win' ? '✅' : progress[s.id] ? '🔁' : '';
    const b = el(`<button><span class="ico">${ICON[s.channel]}</span><span>${esc(tr(s.title))}</span><span class="st" aria-label="${st === '✅' ? t.done : st ? t.retry : ''}">${st}</span></button>`);
    b.onclick = () => play(s);
    list.append(b);
  }
  app.querySelector('#reset').onclick = () => { if (confirm(t.resetQ)) { progress = {}; localStorage.removeItem(KEY); home(); } };
  speak([t.rulesTitle, ...t.rules.map(r => r.replace(/<[^>]+>/g, ''))]);
  scrollTo(0, 0);
}

const fmt = x => tr(x).replace(/^\[(.+?)\] /, '$1: ');

// path = indexes of choices made, so switching language replays the same conversation.
function play(s, path = []) {
  const t = T();
  screen = () => play(s, path);
  app.innerHTML = `
    <div class="phone ${s.channel}">
      <div class="bar"><div class="ava">${ICON[s.channel]}</div><div><b>${esc(tr(s.from))}</b><small>${t.kind[s.channel]}</small></div></div>
      <div class="feed"></div>
    </div>
    <div class="choices"></div>`;
  app.prepend(topbar());
  const feed = app.querySelector('.feed'), choices = app.querySelector('.choices');
  const seen = [];
  const bubble = (x, who) => { seen.push({ x, who }); feed.append(el(`<div class="msg ${who}">${esc(who === 'me' ? tr(x) : fmt(x))}</div>`)); };

  function choose(c) {
    bubble(c.text, 'me');
    if (c.go) step(c.go); else review(s, c.end, seen);
  }
  function step(id) {
    const st = s.steps[id];
    for (const x of st.say) bubble(x, tr(x).startsWith('[') ? 'sys' : 'them');
    choices.innerHTML = '';
    if (settings.big) {
      const b = el(`<button class="btn ghost">${t.listen}</button>`);
      b.onclick = () => speak([...st.say.map(fmt), ...st.choices.map((c, i) => `${i + 1}. ${tr(c.text)}`)]);
      choices.append(b);
    }
    st.choices.forEach((c, i) => {
      const b = el(`<button>${esc(tr(c.text))}</button>`);
      b.onclick = () => { path.push(i); choose(c); };
      choices.append(b);
    });
    speak(st.say.map(fmt)); // speak() cancels the previous queue, so a replay only reads the last step
    choices.lastChild.scrollIntoView({ behavior: 'smooth', block: 'end' });
    return st;
  }
  scrollTo(0, 0);
  let st = step(s.start);
  for (const i of path) { const c = st.choices[i]; if (!c.go) return choose(c); bubble(c.text, 'me'); st = step(c.go); }
}

function review(s, end, seen) {
  const t = T();
  const ok = end === 'win';
  screen = () => review(s, end, seen);
  if (progress[s.id] !== 'win') progress[s.id] = end;
  localStorage.setItem(KEY, JSON.stringify(progress));
  app.innerHTML = `
    <div class="result ${ok ? 'ok' : 'bad'}"><b>${ok ? t.ok : t.bad}</b><p>${esc(tr(s.ends[end]))}</p></div>
    <h2>${t.review}</h2>
    <div class="review">${seen.filter(m => m.who !== 'me').map(m => `<div class="msg">${highlight(fmt(m.x), s.flags)}</div>`).join('')}</div>
    <h2>${s.flags.every(f => f.good) ? t.goodFlags : t.flags}</h2>
    <ul class="flags">${s.flags.map(f => `<li><mark class="${f.good ? 'good' : ''}">${esc(tr(f.phrase))}</mark><br>${esc(tr(f.why))}</li>`).join('')}</ul>
    <div class="row">
      <button class="btn" id="again">${t.again}</button>
      <button class="btn ghost" id="home">${t.back}</button>
    </div>`;
  app.querySelector('#again').onclick = () => play(s);
  app.querySelector('#home').onclick = home;
  speak([ok ? t.ok : t.bad, tr(s.ends[end]), t.flags, ...s.flags.map(f => `${tr(f.phrase)}. ${tr(f.why)}`)]);
  scrollTo(0, 0);
}

applySettings();
fetch('scenarios.json').then(r => r.json()).then(d => { scenarios = d; home(); })
  .catch(() => { app.innerHTML = `<p>${T().loadErr}</p>`; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
