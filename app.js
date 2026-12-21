const $app = document.getElementById('app');
let D = null, EVENTS = [], FF = null;
const RSVP = {}, TASKS = {};
let groupeFiltre = 'all', ROLE = 'joueur';
const MES = new Set();
const ROLES = {joueur:'Joueur', parent:'Parent', coach:'Coach', admin:'Administrateur'};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const JOURS = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const toDate = s => new Date(s + 'T12:00:00');
const fmtLong = s => toDate(s).toLocaleDateString('fr-FR', {weekday:'long',day:'numeric',month:'long'});
const fmtMois = s => toDate(s).toLocaleDateString('fr-FR', {month:'long',year:'numeric'});
const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const dbox = s => { const x = toDate(s); return `<div class="dbox"><span>${JOURS[x.getDay()].slice(0,3)}.</span><b>${x.getDate()}</b><span>${MOIS[x.getMonth()]}</span></div>`; };
const todo = t => /compléter/i.test(t) ? '<span class="todo">À compléter</span>' : esc(t);
const grp = id => D.equipes.find(e => e.id === id);
const initiales = n => n.replace(/[()]/g, '').split(/[\s/]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const teamColor = e => ({'Seniors':'#111214','Jeunes':'#4b4f58','École de hand':'#8a8d93'})[e.categorie] || '#4b4f58';
const avatar = e => `<span class="avatar" style="background:${teamColor(e)}" aria-hidden="true">${esc(initiales(e.nom))}</span>`;
const TYPES = {train:'Entraînement',match:'Match'};


const SMUC = n => /^SMUC HANDBALL/i.test(n || '');
function groupesFfhb(c) {
  const n = c.competition.toLowerCase(), second = c.equipes_smuc.every(x => /\s2$/.test(x)) && c.equipes_smuc.length > 0;
  if (/nationale 3|1ere division masculine|coupe departementale 13 masculine/.test(n)) return [/nationale/.test(n) ? 'seniors-1' : 'seniors-2'];
  const m = n.match(/u(18|15|13)/); if (m) return [`u${m[1]}-${second ? 2 : 1}`];
  if (/u11/.test(n)) return ['u11-1', 'u11-2'];
  if (/u9/.test(n)) return ['mini'];
  return [];
}
const ffComps = id => (FF ? FF.competitions.filter(c => groupesFfhb(c).includes(id)) : []);
const ffTime = d => d ? d.slice(11, 16) : '';
const ffDay = d => d ? d.slice(0, 10) : '';
function ffMatchs() {
  if (!FF) return [];
  const out = [], seen = new Set(), base = (D.matchs || [])[0];
  FF.competitions.forEach(c => groupesFfhb(c).slice(0, 1).forEach(g => c.matchs.forEach(m => {
    if (!m.date) return;
    const home = SMUC(m.domicile), adv = home ? m.exterieur : m.domicile, id = `ff-${g}-${ffDay(m.date)}-${ffTime(m.date).replace(':', '')}-${home ? 'd' : 'e'}`;
    if (seen.has(id)) return; seen.add(id);
    out.push({id, type:'match', groupe:g, date:ffDay(m.date), debut:ffTime(m.date), fin:'', titre:`${m.domicile} – ${m.exterieur}`, lieu: m.salle || (home ? 'Salle du club (à confirmer)' : 'Chez ' + adv), missions: home ? D.missions_match : null, competition:c.competition, poule:c.poule, journee:m.journee, score:m.score_dom !== null && m.score_dom !== '' && m.score_dom != null ? `${m.score_dom} – ${m.score_ext}` : ''});
  })));
  return out;
}


/* ---------- Export calendrier ---------- */
const pad = n => String(n).padStart(2, '0');
function evTimes(e) {
  const hm = (e.debut || '00:00').padStart(5, '0'), [h, m] = hm.split(':').map(Number);
  let fin = e.fin ? e.fin.padStart(5, '0') : null;
  if (!fin) { const t = h * 60 + m + (e.type === 'match' ? 120 : 90); fin = `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; }
  const d = e.date.replace(/-/g, '');
  return {start: `${d}T${hm.replace(':', '')}00`, end: `${d}T${fin.replace(':', '')}00`};
}
const icsEsc = t => String(t ?? '').replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
function icsEvent(e) {
  const t = evTimes(e), g = grp(e.groupe);
  const desc = [g ? g.nom : '', e.competition ? e.competition + (e.poule ? ' · ' + e.poule : '') : '', 'SMUC Handball'].filter(Boolean).join(' · ');
  return ['BEGIN:VEVENT', `UID:${e.id}@smuc-handball`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;TZID=Europe/Paris:${t.start}`, `DTEND;TZID=Europe/Paris:${t.end}`,
    `SUMMARY:${icsEsc((e.type === 'match' ? 'Match · ' : '') + e.titre)}`, `LOCATION:${icsEsc(e.lieu)}`, `DESCRIPTION:${icsEsc(desc)}`, 'END:VEVENT'];
}
function icsFile(list) {
  const tz = ['BEGIN:VTIMEZONE', 'TZID:Europe/Paris', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'END:STANDARD',
    'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'END:DAYLIGHT', 'END:VTIMEZONE'];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SMUC Handball//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:SMUC Handball', ...tz, ...list.flatMap(icsEvent), 'END:VCALENDAR'];
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'));
}
function gcalUrl(e) {
  const t = evTimes(e);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.titre) + '&dates=' + t.start + '/' + t.end + '&ctz=Europe/Paris&location=' + encodeURIComponent(e.lieu || '');
}
const calBtn = (e, cls = 'btn alt') => `<a class="${cls}" href="${icsFile([e])}" download="smuc-${esc(e.id)}.ics">Ajouter au calendrier</a>`;
const calAll = (list, label = 'Exporter vers mon calendrier') => list.length ? `<a class="btn alt" href="${icsFile(list)}" download="smuc-handball.ics">${esc(label)} (${list.length})</a>` : '';

/* ---------- Profils ---------- */
const mesEvents = () => MES.size ? EVENTS.filter(e => MES.has(e.groupe)) : EVENTS;
const monCoachGroupes = () => D.equipes.filter(e => MES.has(e.id));
function convocation(e) {
  const g = grp(e.groupe), body = `Bonjour,\n\nConvocation ${e.type === 'match' ? 'au match' : "à l'entraînement"} : ${e.titre}\nDate : ${fmtLong(e.date)} à ${e.debut}\nLieu : ${e.lieu}\n\nMerci de répondre Présent / Absent dans l'application SMUC Handball.\n\n${g ? g.nom : ''}`;
  return `mailto:?subject=${encodeURIComponent('Convocation · ' + e.titre)}&body=${encodeURIComponent(body)}`;
}
function manques() {
  const out = [];
  D.equipes.forEach(e => { if (/compléter|confirmer/i.test(e.coach)) out.push(`${e.nom} : coach à renseigner`); if (!e.entrainements.length) out.push(`${e.nom} : aucun créneau d'entraînement`); });
  if (!FF) out.push('Données FFHandball indisponibles');
  return out;
}
function profil() {
  const gchips = D.equipes.map(e => `<label class="check"><input type="checkbox" data-mes="${esc(e.id)}"${MES.has(e.id) ? ' checked' : ''}><span>${esc(e.nom)}</span></label>`).join('');
  const lab = {joueur:'Mes groupes', parent:"Groupes de mon enfant", coach:'Les groupes que j’entraîne', admin:''}[ROLE];
  let panel = '';
  const prochains = mesEvents().filter(e => e.type === 'match');
  if (ROLE === 'joueur' || ROLE === 'parent') {
    const nx = mesEvents().slice(0, 5);
    const need = EVENTS.filter(e => e.missions && (!MES.size || MES.has(e.groupe))).slice(0, 4);
    panel = `<h2 class="mois sans">${ROLE === 'parent' ? 'Prochains rendez-vous de mon enfant' : 'Mes prochains rendez-vous'}</h2>${MES.size ? nx.map(eventCard).join('') || '<p class="todo">Rien de prévu.</p>' : '<p class="todo">Choisissez au moins un groupe ci-dessus.</p>'}
    <p>${calAll(mesEvents(), 'Exporter mon planning')}</p>
    ${ROLE === 'parent' ? `<h2 class="mois sans">Donner un coup de main</h2><p class="note" style="margin-top:0">Les matchs à domicile ont besoin de parents bénévoles (table de marque, buvette, accueil).</p>${need.map(e => `<a class="row" href="#/evenements/${esc(e.id)}">${dbox(e.date)}<div class="grow"><strong>${esc(e.titre)}</strong><br><small>${e.missions.map(m => esc(m.mission) + ' ×' + m.places).join(' · ')}</small></div><span class="chev" aria-hidden="true">›</span></a>`).join('') || '<p class="todo">Aucun match à domicile pour le moment.</p>'}` : ''}`;
  } else if (ROLE === 'coach') {
    const gs = monCoachGroupes();
    panel = !gs.length ? '<p class="todo">Choisissez vos groupes ci-dessus.</p>' : gs.map(g => {
      const evs = EVENTS.filter(e => e.groupe === g.id).slice(0, 5);
      return `<section class="card"><h3>${esc(g.nom)}</h3><p class="note" style="margin-top:0">Coach : ${todo(g.coach)}</p>
      ${evs.map(e => `<div class="row" style="flex-wrap:wrap">${dbox(e.date)}<div class="grow"><strong>${esc(e.titre)}</strong><br><small>${when(e)} · ${todo(e.lieu)}</small></div><a class="btn alt" href="${convocation(e)}">Convoquer</a></div>`).join('') || '<p class="todo">Aucun événement.</p>'}
      ${ffComps(g.id).map(c => `<p class="note"><a href="${esc(c.url)}" target="_blank" rel="noopener">Feuille de poule FFHandball : ${esc(c.competition)}</a></p>`).join('')}</section>`;
    }).join('') + `<p>${calAll(mesEvents(), 'Exporter le calendrier de mes groupes')}</p><p class="note">Le bouton Convoquer prépare un e-mail ; ajoutez les adresses de vos joueurs ou parents.</p>`;
  } else {
    const matchs = EVENTS.filter(e => e.type === 'match'), need = matchs.filter(e => e.missions);
    const m = manques();
    panel = `<h2 class="mois sans">Tableau de bord</h2><div class="grid">
    <div class="card"><h3>${D.equipes.length}</h3><p>groupes</p></div><div class="card"><h3>${matchs.length}</h3><p>matchs à venir</p></div>
    <div class="card"><h3>${need.length}</h3><p>matchs à domicile avec missions bénévoles</p></div><div class="card"><h3>${FF ? esc(new Date(FF.maj).toLocaleDateString('fr-FR', {day:'numeric',month:'short'})) : '–'}</h3><p>dernière synchronisation FFHandball</p></div></div>
    <h2 class="mois sans">À compléter</h2>${m.length ? `<ul class="list">${m.map(x => `<li class="row"><div class="grow">${esc(x)}</div></li>`).join('')}</ul>` : '<p>Rien à signaler.</p>'}
    <h2 class="mois sans">Actions</h2><div class="card"><p><a class="btn" href="https://github.com/sylvainlauricella-ai/smuc-handball/actions/workflows/maj-ffhb.yml" target="_blank" rel="noopener">Lancer la synchronisation FFHandball</a></p>
    <p><a class="btn alt" href="https://github.com/sylvainlauricella-ai/smuc-handball/edit/main/data/club.json" target="_blank" rel="noopener">Modifier les infos du club</a></p>
    <p>${calAll(EVENTS, 'Exporter tout le calendrier du club')}</p></div>
    <p class="note">Les actions GitHub demandent un compte autorisé sur le dépôt.</p>`;
  }
  return `<h1>Mon profil</h1>
  <p class="lead">Choisissez votre profil pour adapter l'application.</p>
  <div class="filters scroll" role="group" aria-label="Profil">${Object.entries(ROLES).map(([k, l]) => `<button class="chip" data-role="${k}" aria-pressed="${k === ROLE}">${l}</button>`).join('')}</div>
  ${lab ? `<h2 class="mois sans">${lab}</h2><div class="card"><fieldset class="mes">${gchips}</fieldset></div>` : ''}
  ${panel}
  <p class="note">Les profils personnalisent l'affichage sur cet appareil. Ils ne protègent pas l'accès : n'y mettez aucune donnée personnelle.</p>`;
}

function buildEvents() {
  const ev = [], start = new Date(); start.setHours(12, 0, 0, 0);
  const jour = {lundi:1,mardi:2,mercredi:3,jeudi:4,vendredi:5,samedi:6,dimanche:0};
  for (let i = 0; i < 21; i++) {
    const day = new Date(start); day.setDate(start.getDate() + i);
    D.equipes.forEach(e => e.entrainements.forEach((t, k) => {
      if (jour[t.jour.toLowerCase()] !== day.getDay()) return;
      const [a, b] = t.heure.split('-').map(h => h.replace('h', ':'));
      ev.push({id:`${e.id}-${iso(day)}-${k}`, type:'train', groupe:e.id, date:iso(day), debut:a, fin:b, titre:`Entraînement ${e.nom}`, lieu:t.lieu});
    }));
  }
  ffMatchs().forEach(m => ev.push(m));
  const today = iso(start);
  const now = new Date(), hm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  return ev.filter(x => x.date > today || (x.date === today && x.debut.padStart(5,'0') >= hm)).sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
}

function rsvpButtons(id) {
  const v = RSVP[id];
  return `<div class="rsvp" role="group" aria-label="Votre réponse">${[['oui','Présent'],['non','Absent'],['peut','Peut-être']].map(([k, l]) => `<button class="rs ${k}" data-rsvp="${id}" data-val="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
}
const when = e => `${esc(e.debut)}${e.fin ? ' – ' + esc(e.fin) : ''}`;

function eventCard(e) {
  const g = grp(e.groupe), v = RSVP[e.id];
  return `<article class="ev"><a class="ev-main" href="#/evenements/${esc(e.id)}">${dbox(e.date)}<div class="grow"><span class="chip-type ${e.type}">${TYPES[e.type]}</span><h3>${esc(e.titre)}</h3><p>${when(e)} · ${todo(e.lieu)}</p>${e.missions ? '<p class="vol">Bénévoles recherchés</p>' : ''}</div></a>${rsvpButtons(e.id)}<p class="ev-cal"><a href="${icsFile([e])}" download="smuc-${esc(e.id)}.ics">Ajouter au calendrier</a></p></article>`;
}

function evenements() {
  const chips = [{id:'all',nom:'Tous'}, ...(MES.size && ROLE !== 'admin' ? [{id:'mine',nom:'Mes groupes'}] : []), ...D.equipes.map(e => ({id:e.id, nom:e.nom}))];
  const list = EVENTS.filter(e => groupeFiltre === 'all' || (groupeFiltre === 'mine' ? MES.has(e.groupe) : e.groupe === groupeFiltre));
  let mois = '', html = '';
  list.forEach(e => { const m = fmtMois(e.date); if (m !== mois) { mois = m; html += `<h2 class="mois">${esc(m)}</h2>`; } html += eventCard(e); });
  return `<h1>Événements</h1>
  <div class="filters scroll" role="group" aria-label="Filtrer par groupe">${chips.map(c => `<button class="chip" data-g="${esc(c.id)}" aria-pressed="${c.id === groupeFiltre}">${esc(c.nom)}</button>`).join('')}</div>
  ${html || '<p class="todo">Aucun événement à venir pour ce groupe.</p>'}
  <p>${calAll(list, 'Exporter vers mon calendrier')}</p>
  <p class="note">Entraînements générés d'après le planning 2026-2027. Les matchs viennent du site de la FFHandball${FF ? ', mis à jour le ' + esc(new Date(FF.maj).toLocaleDateString('fr-FR', {day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})) : ''}.</p>`;
}

function evenement(id) {
  const e = EVENTS.find(x => x.id === id);
  if (!e) return `<a class="back" href="#/evenements">← Événements</a><p>Événement introuvable.</p>`;
  const g = grp(e.groupe), v = RSVP[e.id];
  const msg = {oui:'Vous avez répondu : présent.', non:'Vous avez répondu : absent.', peut:'Vous avez répondu : peut-être.'}[v];
  return `<a class="back" href="#/evenements">← Événements</a>
  <section class="detail"><span class="chip-type ${e.type}">${TYPES[e.type]}</span><h1>${esc(e.titre)}</h1>
  <dl><dt>Quand</dt><dd>${esc(fmtLong(e.date))}, ${when(e)}</dd><dt>Où</dt><dd>${todo(e.lieu)}</dd>${g ? `<dt>Groupe</dt><dd><a href="#/groupes/${esc(g.id)}">${esc(g.nom)}</a>${g.coach ? ' · Coach : ' + todo(g.coach) : ''}</dd>` : ''}</dl></section>
  <section class="card"><h2>Ajouter à mon agenda</h2><p>${calBtn(e)} <a class="btn alt" href="${gcalUrl(e)}" target="_blank" rel="noopener">Google Agenda</a></p></section>
  <section class="card"><h2>${ROLE === 'parent' ? 'Votre enfant sera-t-il présent ?' : 'Serez-vous présent ?'}</h2>${rsvpButtons(e.id)}<p class="note" role="status">${msg ? esc(msg) + ' Réponse enregistrée sur cet appareil pour cette visite.' : 'Répondez pour prévenir le coach.'}</p></section>
  ${e.missions ? volontaires(e) : ''}`;
}

function volontaires(e) {
  const t = TASKS[e.id];
  return `<section class="card"><h2>Bénévoles</h2><p class="note" style="margin-top:0">Ce match demande de l'aide. Choisissez une ou plusieurs missions.</p>
  ${t ? `<div class="okbox" role="status"><strong>Merci ${esc(t.nom)}.</strong> Votre email d'inscription (${esc(t.missions.join(', '))}) est prêt. Envoyez-le pour confirmer.</div>` : ''}
  <form id="form" class="form" novalidate><fieldset><legend>Missions</legend>
  ${e.missions.map(y => `<label class="check"><input type="checkbox" name="mission" value="${esc(y.mission)}"><span><strong>${esc(y.mission)}</strong><br><small>${y.places} place${y.places > 1 ? 's' : ''} à pourvoir</small></span></label>`).join('')}</fieldset>
  <label>Nom et prénom<input name="nom" required autocomplete="name"></label>
  <label>Téléphone<input name="tel" type="tel" required autocomplete="tel"></label>
  <label>Message (facultatif)<textarea name="msg" rows="2"></textarea></label>
  <p id="err" class="err" role="alert" hidden></p>
  <button class="btn" type="submit">Je m'inscris</button></form></section>`;
}

function bindForm(id) {
  const f = document.getElementById('form'); if (!f) return;
  const e = EVENTS.find(x => x.id === id);
  f.onsubmit = ev => {
    ev.preventDefault();
    const fd = new FormData(f), missions = fd.getAll('mission'), nom = (fd.get('nom') || '').trim(), tel = (fd.get('tel') || '').trim();
    const err = document.getElementById('err');
    if (!missions.length || !nom || !tel) { err.hidden = false; err.textContent = 'Choisissez au moins une mission et renseignez votre nom et votre téléphone.'; return; }
    TASKS[id] = {nom, missions};
    const body = `Bonjour,\n\nJe souhaite m'inscrire comme bénévole.\n\nÉvénement : ${e.titre}\nDate : ${fmtLong(e.date)} à ${e.debut}\nLieu : ${e.lieu}\nMission(s) : ${missions.join(', ')}\n\nNom : ${nom}\nTéléphone : ${tel}\n${fd.get('msg') ? '\nMessage : ' + fd.get('msg') + '\n' : ''}\nMerci !`;
    location.href = `mailto:${D.benevoles.contact}?subject=${encodeURIComponent('Bénévolat · ' + e.titre)}&body=${encodeURIComponent(body)}`;
    setTimeout(route, 400);
  };
}

function groupes() {
  const cats = [...new Set(D.equipes.map(e => e.categorie))];
  return `<h1>Groupes</h1>` + cats.map(c => `<h2 class="mois">${esc(c)}</h2><ul class="list">${D.equipes.filter(e => e.categorie === c).map(e => `<li><a class="row" href="#/groupes/${esc(e.id)}">${avatar(e)}<div class="grow"><strong>${esc(e.nom)}</strong><br><small>Coach : ${todo(e.coach)}</small></div><span class="chev" aria-hidden="true">›</span></a></li>`).join('')}</ul>`).join('');
}


function ffBloc(id) {
  const cs = ffComps(id);
  if (!cs.length) return '';
  const fd = d => d ? new Date(d).toLocaleDateString('fr-FR', {day:'numeric',month:'short'}) : 'date à fixer';
  return `<h2 class="mois">Championnat (FFHandball)</h2>` + cs.map(c => {
    const res = c.matchs.filter(m => m.score_dom !== null && m.score_dom !== '' && m.score_dom !== undefined).slice(-5).reverse();
    const cl = c.classement, i = cl.findIndex(x => SMUC(x.equipe) && c.equipes_smuc.includes(x.equipe));
    const rows = cl.length > 8 && i >= 0 ? cl.slice(Math.max(0, i - 2), i + 3) : cl;
    return `<section class="card ff"><h3>${esc(c.competition)}</h3><p class="note" style="margin-top:0">${esc(c.poule)}</p>
    ${res.length ? `<h4>Derniers résultats</h4><ul class="res">${res.map(m => `<li><span>${esc(fd(m.date))}</span><span class="eq">${esc(m.domicile)} – ${esc(m.exterieur)}</span><b>${esc(m.score_dom)} – ${esc(m.score_ext)}</b></li>`).join('')}</ul>` : ''}
    ${rows.length ? `<h4>Classement</h4><table class="cl"><thead><tr><th>#</th><th>Équipe</th><th>Pts</th><th>J</th><th>Diff</th></tr></thead><tbody>${rows.map(x => `<tr${SMUC(x.equipe) ? ' class="me"' : ''}><td>${esc(x.rang)}</td><td>${esc(x.equipe)}</td><td>${esc(x.pts)}</td><td>${esc(x.j)}</td><td>${esc(x.diff)}</td></tr>`).join('')}</tbody></table>` : ''}
    <p class="note"><a href="${esc(c.url)}" target="_blank" rel="noopener">Voir sur ffhandball.fr</a></p></section>`;
  }).join('') + `<p class="note">Données FFHandball, mises à jour automatiquement (dernière : ${esc(new Date(FF.maj).toLocaleString('fr-FR', {dateStyle:'long', timeStyle:'short'}))}).</p>`;
}

function groupe(id) {
  const e = grp(id);
  if (!e) return `<a class="back" href="#/groupes">← Groupes</a><p>Groupe introuvable.</p>`;
  const all = EVENTS.filter(x => x.groupe === id), evs = [...all.filter(x => x.type === 'match').slice(0, 4), ...all.filter(x => x.type !== 'match').slice(0, 4)].sort((a, b) => (a.date + a.debut).localeCompare(b.date + b.debut));
  return `<a class="back" href="#/groupes">← Groupes</a>
  <section class="gh">${avatar(e)}<div><h1>${esc(e.nom)}</h1><span class="tag">${esc(e.categorie)}</span></div></section>
  <section class="card"><dl><dt>Coach</dt><dd>${todo(e.coach)}</dd><dt>Entraînements</dt><dd>${e.entrainements.map(t => `${esc(t.jour)} ${esc(t.heure)}<br><small>${esc(t.lieu)}</small>`).join('<br>')}</dd></dl></section>
  ${ffBloc(id)}
  <h2 class="mois">Prochains événements</h2>
  ${evs.map(eventCard).join('') || '<p class="todo">Aucun événement.</p>'}`;
}

function actus() {
  return `<h1>Actus</h1>${D.actualites.map(a => `<article class="card post"><div class="post-h"><img src="logo.png" alt="" width="36" height="40"><div><strong>SMUC Handball</strong><br><small>${esc(toDate(a.date).toLocaleDateString('fr-FR', {day:'numeric',month:'long',year:'numeric'}))}</small></div></div><h3>${esc(a.titre)}</h3><p>${esc(a.texte)}</p></article>`).join('')}`;
}

function benevoles() {
  const b = D.benevoles, need = EVENTS.filter(e => e.missions);
  return `<h1>Bénévoles</h1><p class="lead">${esc(b.intro)}</p>
  <h2 class="mois">Matchs qui ont besoin de vous</h2>
  ${need.map(e => `<a class="row" href="#/evenements/${esc(e.id)}">${dbox(e.date)}<div class="grow"><strong>${esc(e.titre)}</strong><br><small>${e.missions.map(m => esc(m.mission) + ' ×' + m.places).join(' · ')}</small></div>${TASKS[e.id] ? '<span class="tag">Inscrit</span>' : '<span class="chev" aria-hidden="true">›</span>'}</a>`).join('') || '<p class="todo">Aucun match pour le moment.</p>'}
  <h2 class="mois">Les missions</h2>
  <div class="grid">${b.missions.map(m => `<div class="card"><h3>${esc(m.nom)}</h3><p>${esc(m.detail)}</p></div>`).join('')}</div>
  <h2 class="mois">Documents</h2>
  <ul class="list">${b.documents.map(d => `<li class="row"><div class="grow">${esc(d.titre)}</div>${d.url ? `<a class="btn alt" href="${esc(d.url)}">Ouvrir</a>` : '<span class="todo">Bientôt disponible</span>'}</li>`).join('')}</ul>
  <p class="note">Une question ? <a href="mailto:${esc(b.contact)}">${esc(b.contact)}</a></p>`;
}

function club() {
  const c = D.club;
  return `<h1>Le club</h1><p class="lead">${esc(c.presentation)}</p>
  <h2 class="mois">Infos pratiques</h2>
  <div class="grid">${D.infos.map(i => `<div class="card"><h3>${esc(i.titre)}</h3><p>${esc(i.texte)}</p>${i.lien ? `<p><a href="${esc(i.lien)}" target="_blank" rel="noopener">Ouvrir le document</a></p>` : ''}</div>`).join('')}</div>
  <h2 class="mois">Contact</h2>
  <div class="card"><dl><dt>Email</dt><dd><a href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a></dd><dt>Téléphone</dt><dd>${esc(c.contact.telephone)}</dd><dt>Adresse</dt><dd>${esc(c.contact.adresse)}</dd></dl></div>
  <h2 class="mois">Responsables</h2>
  <div class="grid">${c.responsables.map(r => `<div class="card"><span class="tag">${esc(r.role)}</span><h3>${esc(r.nom)}</h3>${r.tel ? `<p><a href="tel:${esc(r.tel.replace(/ /g,''))}">${esc(r.tel)}</a></p>` : ''}${r.email ? `<p><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>` : ''}</div>`).join('')}</div>
  <p class="note">Source : <a href="${esc(c.source)}">smuc.fr</a></p>`;
}

function route() {
  if (!D) return;
  let [, tab = 'evenements', id] = (location.hash || '#/evenements').split('/');
  if (tab === 'infos') tab = 'club';
  if (tab === 'inscriptions') tab = 'benevoles';
  const views = {evenements: () => id ? evenement(id) : evenements(), groupes: () => id ? groupe(id) : groupes(), actus, benevoles, club, profil};
  $app.innerHTML = (views[tab] || views.evenements)();
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => { groupeFiltre = b.dataset.g; route(); });
  document.querySelectorAll('[data-rsvp]').forEach(b => b.onclick = () => { RSVP[b.dataset.rsvp] = b.dataset.val; const y = window.scrollY; route(); window.scrollTo(0, y); });
  document.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { ROLE = b.dataset.role; if (ROLE === 'admin') MES.clear(); route(); });
  document.querySelectorAll('[data-mes]').forEach(b => b.onchange = () => { b.checked ? MES.add(b.dataset.mes) : MES.delete(b.dataset.mes); const y = window.scrollY; route(); window.scrollTo(0, y); });
  const pb = document.getElementById('profil-btn'); if (pb) pb.textContent = ROLES[ROLE];
  if (tab === 'evenements' && id) bindForm(id);
  if (!document.body.dataset.keep) window.scrollTo(0, 0);
}

fetch('data/club.json').then(r => r.json())
  .then(d => { D = d; return fetch('data/ffhb.json', {cache:'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null); })
  .then(f => { FF = f; EVENTS = buildEvents(); route(); })
  .catch(() => { $app.innerHTML = '<p>Impossible de charger les données du club.</p>'; });
window.addEventListener('hashchange', route);
