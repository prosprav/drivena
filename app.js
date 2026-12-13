const app = document.getElementById('app');
const KEY = 'stop-alayaq-progress';
const ICON = { call: '📞', sms: '✉️', chat: '💬' };
const KIND = { call: 'Входящий звонок', sms: 'СМС', chat: 'Мессенджер' };
let scenarios = [];
let progress = JSON.parse(localStorage.getItem(KEY) || '{}');

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

function highlight(text, flags) {
  let html = esc(text);
  for (const f of flags) html = html.split(esc(f.phrase)).join(`<mark class="${f.good ? 'good' : ''}">${esc(f.phrase)}</mark>`);
  return html;
}

function home() {
  const done = scenarios.filter(s => progress[s.id] === 'win').length;
  const pct = scenarios.length ? Math.round(done / scenarios.length * 100) : 0;
  app.innerHTML = `
    <h1>Стоп, алаяқ!</h1>
    <p class="muted">Тренажёр: научитесь распознавать мошенников, пока это безопасно.</p>
    <h2>Три золотых правила</h2>
    <ol class="rules">
      <li>🔒 <b>Код из СМС нельзя говорить никому</b> — даже «банку» и «полиции».</li>
      <li>📞 Звонят «из банка»? <b>Положите трубку и перезвоните сами</b> по номеру на обратной стороне карты.</li>
      <li>⏱️ <b>Торопят и пугают</b> — это почти наверняка мошенник.</li>
    </ol>
    <h2>Ваша защищённость: ${pct}%</h2>
    <div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
    <h2>Ситуации</h2>
    <div class="list"></div>
    <div class="row"><button class="btn ghost" id="reset">Сбросить прогресс</button></div>
    <p class="muted" style="margin-top:16px">Чтобы установить: меню браузера → «Добавить на главный экран». Все банки, имена и номера в тренажёре вымышлены.</p>`;
  const list = app.querySelector('.list');
  for (const s of scenarios) {
    const st = progress[s.id] === 'win' ? '✅' : progress[s.id] ? '🔁' : '';
    const b = el(`<button><span style="font-size:26px">${ICON[s.channel]}</span><span>${esc(s.title)}</span><span class="st" aria-label="${st === '✅' ? 'пройдено' : st ? 'попробуйте ещё раз' : ''}">${st}</span></button>`);
    b.onclick = () => play(s);
    list.append(b);
  }
  app.querySelector('#reset').onclick = () => { if (confirm('Сбросить весь прогресс?')) { progress = {}; localStorage.removeItem(KEY); home(); } };
  scrollTo(0, 0);
}

function play(s) {
  const seen = [];
  app.innerHTML = `
    <div class="phone ${s.channel}">
      <div class="bar"><div class="ava">${ICON[s.channel]}</div><div><b>${esc(s.from)}</b><small>${KIND[s.channel]}</small></div></div>
      <div class="feed"></div>
    </div>
    <div class="choices"></div>`;
  const feed = app.querySelector('.feed'), choices = app.querySelector('.choices');
  const bubble = (text, who) => { seen.push({ text, who }); feed.append(el(`<div class="msg ${who}">${esc(text)}</div>`)); };

  function step(id) {
    const st = s.steps[id];
    for (const line of st.say) bubble(line.replace(/^\[(.+?)\] /, '$1: '), line.startsWith('[') ? 'sys' : 'them');
    choices.innerHTML = '';
    for (const c of st.choices) {
      const b = el(`<button>${esc(c.text)}</button>`);
      b.onclick = () => {
        bubble(c.text, 'me');
        if (c.go) step(c.go); else review(s, c.end, seen);
      };
      choices.append(b);
    }
    choices.firstChild.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }
  scrollTo(0, 0);
  step(s.start);
}

function review(s, end, seen) {
  const ok = end === 'win';
  if (progress[s.id] !== 'win') progress[s.id] = end;
  localStorage.setItem(KEY, JSON.stringify(progress));
  app.innerHTML = `
    <div class="result ${ok ? 'ok' : 'bad'}"><b>${ok ? '✅ Вы защитились!' : '⚠️ Вас обманули'}</b><p>${esc(s.ends[end])}</p></div>
    <h2>Разбор разговора</h2>
    <div class="review">${seen.filter(m => m.who !== 'me').map(m => `<div class="msg">${highlight(m.text, s.flags)}</div>`).join('')}</div>
    <h2>${s.flags.every(f => f.good) ? 'Почему это не обман' : 'Признаки обмана'}</h2>
    <ul class="flags">${s.flags.map(f => `<li><mark class="${f.good ? 'good' : ''}">${esc(f.phrase)}</mark><br>${esc(f.why)}</li>`).join('')}</ul>
    <div class="row">
      <button class="btn" id="again">Пройти ещё раз</button>
      <button class="btn ghost" id="home">К списку ситуаций</button>
    </div>`;
  app.querySelector('#again').onclick = () => play(s);
  app.querySelector('#home').onclick = home;
  scrollTo(0, 0);
}

fetch('scenarios.json').then(r => r.json()).then(d => { scenarios = d; home(); })
  .catch(() => { app.innerHTML = '<p>Не удалось загрузить сценарии. Проверьте интернет и обновите страницу.</p>'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
