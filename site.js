'use strict';

const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
function setMenu(open) {
  navigation.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (event.target.closest('a,button')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});


const feed = 'https://wuegkedznuzcbwcfmqma.supabase.co';
const publicKey = 'sb_publishable_tIf_j7j9Xh6ZdZzSSeE3rQ_KF3s3U1K';
const byId = id => document.getElementById(id);
const nextMatch = byId('next');
const lineupToggle = byId('calendar-toggle');
const lineupPanel = byId('calendar');
const status = byId('calendar-state');
const dateFmt = new Intl.DateTimeFormat('it-IT', {dateStyle:'full', timeZone:'UTC'});
const romeIso = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Rome', year:'numeric', month:'2-digit', day:'2-digit'});
const plain = value => typeof value === 'string' ? value.trim() : '';

lineupToggle.addEventListener('click', () => {
  lineupPanel.hidden = !lineupPanel.hidden;
  lineupToggle.setAttribute('aria-expanded', String(!lineupPanel.hidden));
  lineupToggle.textContent = lineupPanel.hidden ? 'Vedi formazione' : 'Nascondi formazione';
});

function day(iso) { return new Date(iso + 'T12:00:00Z'); }
function validDay(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso) && Number.isFinite(+day(iso)) && day(iso).toISOString().slice(0, 10) === iso; }
function matchInfo(m) { return [dateFmt.format(day(m.data)), plain(m.orario) ? 'ore ' + m.orario : '', plain(m.luogo)].filter(Boolean).join(' · '); }
function played(m) { return Array.isArray(m.risultato) && m.risultato.length === 2; }
function teamLabel(m) {
  const away = Boolean(m.trasferta);
  const teams = away ? [m.avversario, 'Gemina FC'] : ['Gemina FC', m.avversario];
  if (!played(m)) return teams.join(' – ');
  const [ours, theirs] = m.risultato;
  return teams.join(away ? ' ' + theirs + '–' + ours + ' ' : ' ' + ours + '–' + theirs + ' ');
}
function el(name, content) {
  const node = document.createElement(name);
  if (content) node.textContent = content;
  return node;
}
function publishedPlayers(m) {
  const pitch = Array.isArray(m.campo) ? m.campo.map(p => ({name:plain(p?.cognome), number:p?.numero})).filter(p=>p.name) : [];
  return pitch.length ? pitch : (Array.isArray(m.formazione) ? m.formazione.map(name=>({name:plain(name)})).filter(p=>p.name) : []);
}
function lineup(m, players) {
  const list = el('ul');
  players.forEach(p=>list.append(el('li',[p.number ?? '', p.name].filter(String).join(' · '))));
  return [el('h4',['Formazione pubblicata',plain(m.modulo)].filter(Boolean).join(' · ')),list];
}
function listRow(title, info, note) {
  const li = el('li');
  li.append(el('strong',title),el('span',info));
  if (note) li.append(el('span',note));
  return li;
}
function fillList(id, emptyId, items) {
  const list = byId(id);
  list.replaceChildren(...items);
  list.hidden = items.length === 0;
  byId(emptyId).hidden = items.length > 0;
}
function featuredMatch(matches, today, next) {
  const monday = day(today);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
  const sunday = new Date(+monday);
  sunday.setUTCDate(monday.getUTCDate()+6);
  const start = monday.toISOString().slice(0,10), end = sunday.toISOString().slice(0,10);
  if (next && next.data <= end) return next;
  return matches.filter(m=>played(m) && m.data >= start && m.data <= today).at(-1) || next;
}
function publicEvents(upcoming) {
  // Public supporter invitation only. Do not copy events from the private Spogliatoio.
  const tiburon = upcoming.find(m => plain(m.avversario).toUpperCase() === 'FC TIBURON');
  return tiburon ? [listRow('Coppa di Lega · Tutti al campo',matchInfo(tiburon),'Vieni a sostenere la Gemina contro l’FC Tiburon.')] : [];
}
function renderMatches(data, fallback = false) {
  const matches = data.filter(m=>m && validDay(m.data) && plain(m.avversario))
    .sort((a,b)=>a.data.localeCompare(b.data) || plain(a.orario).localeCompare(plain(b.orario)));
  const today = romeIso.format(new Date());
  const future = matches.filter(m=>m.data >= today && !played(m));
  // Show only the nearest fixture within seven days; keep the full record in Spogliatoio.
  const limit = day(today);
  limit.setUTCDate(limit.getUTCDate() + 7);
  const upcoming = future[0]?.data <= limit.toISOString().slice(0,10) ? future.slice(0,1) : [];
  const next = upcoming[0];
  const featured = featuredMatch(matches,today,next);
  const players = next && publishedPlayers(next);
  lineupPanel.hidden = true;
  lineupToggle.hidden = !players?.length;
  lineupToggle.textContent = 'Vedi formazione';
  lineupToggle.setAttribute('aria-expanded','false');
  lineupPanel.replaceChildren(...(players?.length ? lineup(next,players) : []));
  nextMatch.textContent = next ? teamLabel(next)+' · '+matchInfo(next) : future.length ? 'Nessuna partita imminente.' : 'Partita da definire';

  byId('matchday-when').textContent = featured ? teamLabel(featured)+' · '+matchInfo(featured) : future.length ? 'Nessun Match Day imminente.' : 'Partita da definire';
  const matchdayPlayers = featured && publishedPlayers(featured);
  byId('matchday-lineup').replaceChildren(...(matchdayPlayers?.length ? lineup(featured,matchdayPlayers) : featured ? [el('p','Formazione non ancora pubblicata.')] : []));
  const row = m => listRow(teamLabel(m),matchInfo(m));
  fillList('fixtures','fixtures-empty',upcoming.map(row));
  const past = matches.filter(played).reverse();
  byId('past-list').replaceChildren(...past.map(row));
  byId('past-fixtures').hidden = !past.length;
  fillList('fan-events','events-empty',publicEvents(upcoming));
  status.textContent = fallback ? 'Ultimo calendario verificato: 11 dicembre 2026. Aggiornamenti in tempo reale al momento non disponibili.' : '';
  status.hidden = !fallback;
}

async function loadMatches() {
  try {
    const response = await fetch(feed + '/rest/v1/gemina_partite_web?id=eq.c8&select=partite', {
      headers: {apikey: publicKey},
      signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined,
    });
    if (!response.ok) throw new Error('Dati non disponibili');
    const [record] = await response.json();
    if (!Array.isArray(record?.partite)) throw new Error('Calendario assente');
    renderMatches(record.partite);
  } catch {
    try {
      const backup=await fetch('calendario-pubblico-c8.json');
      if(!backup.ok) throw new Error('Calendario assente');
      renderMatches(await backup.json(),true);
    } catch {
      status.textContent='Calendario momentaneamente non disponibile.';
      status.hidden=false;
    }
  }
}

loadMatches();
