const $app = document.getElementById('app');
let D = null, EVENTS = [];
const RSVP = {}, TASKS = {};
let groupeFiltre = 'all';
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
  D.matchs.forEach(m => ev.push({id:m.id, type:'match', groupe:m.groupe, date:m.date, debut:m.heure, fin:'', titre:`${m.equipe} · ${m.adversaire}`, lieu:m.lieu, missions:m.missions}));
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
  return `<article class="ev"><a class="ev-main" href="#/evenements/${esc(e.id)}">${dbox(e.date)}<div class="grow"><span class="chip-type ${e.type}">${TYPES[e.type]}</span><h3>${esc(e.titre)}</h3><p>${when(e)} · ${todo(e.lieu)}</p>${e.missions ? '<p class="vol">Bénévoles recherchés</p>' : ''}</div></a>${rsvpButtons(e.id)}${v ? '' : ''}</article>`;
}

function evenements() {
  const chips = [{id:'all',nom:'Tous'}, ...D.equipes.map(e => ({id:e.id, nom:e.nom}))];
  const list = EVENTS.filter(e => groupeFiltre === 'all' || e.groupe === groupeFiltre);
  let mois = '', html = '';
  list.forEach(e => { const m = fmtMois(e.date); if (m !== mois) { mois = m; html += `<h2 class="mois">${esc(m)}</h2>`; } html += eventCard(e); });
  return `<h1>Événements</h1>
  <div class="filters scroll" role="group" aria-label="Filtrer par groupe">${chips.map(c => `<button class="chip" data-g="${esc(c.id)}" aria-pressed="${c.id === groupeFiltre}">${esc(c.nom)}</button>`).join('')}</div>
  ${html || '<p class="todo">Aucun événement à venir pour ce groupe.</p>'}
  <p class="note">Entraînements générés d'après le planning 2026-2027. Les matchs sont des exemples à confirmer.</p>`;
}

function evenement(id) {
  const e = EVENTS.find(x => x.id === id);
  if (!e) return `<a class="back" href="#/evenements">← Événements</a><p>Événement introuvable.</p>`;
  const g = grp(e.groupe), v = RSVP[e.id];
  const msg = {oui:'Vous avez répondu : présent.', non:'Vous avez répondu : absent.', peut:'Vous avez répondu : peut-être.'}[v];
  return `<a class="back" href="#/evenements">← Événements</a>
  <section class="detail"><span class="chip-type ${e.type}">${TYPES[e.type]}</span><h1>${esc(e.titre)}</h1>
  <dl><dt>Quand</dt><dd>${esc(fmtLong(e.date))}, ${when(e)}</dd><dt>Où</dt><dd>${todo(e.lieu)}</dd>${g ? `<dt>Groupe</dt><dd><a href="#/groupes/${esc(g.id)}">${esc(g.nom)}</a>${g.coach ? ' · Coach : ' + todo(g.coach) : ''}</dd>` : ''}</dl></section>
  <section class="card"><h2>Serez-vous présent ?</h2>${rsvpButtons(e.id)}<p class="note" role="status">${msg ? esc(msg) + ' Réponse enregistrée sur cet appareil pour cette visite.' : 'Répondez pour prévenir le coach.'}</p></section>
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

function groupe(id) {
  const e = grp(id);
  if (!e) return `<a class="back" href="#/groupes">← Groupes</a><p>Groupe introuvable.</p>`;
  const evs = EVENTS.filter(x => x.groupe === id).slice(0, 8);
  return `<a class="back" href="#/groupes">← Groupes</a>
  <section class="gh">${avatar(e)}<div><h1>${esc(e.nom)}</h1><span class="tag">${esc(e.categorie)}</span></div></section>
  <section class="card"><dl><dt>Coach</dt><dd>${todo(e.coach)}</dd><dt>Entraînements</dt><dd>${e.entrainements.map(t => `${esc(t.jour)} ${esc(t.heure)}<br><small>${esc(t.lieu)}</small>`).join('<br>')}</dd></dl></section>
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
  const views = {evenements: () => id ? evenement(id) : evenements(), groupes: () => id ? groupe(id) : groupes(), actus, benevoles, club};
  $app.innerHTML = (views[tab] || views.evenements)();
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => { groupeFiltre = b.dataset.g; route(); });
  document.querySelectorAll('[data-rsvp]').forEach(b => b.onclick = () => { RSVP[b.dataset.rsvp] = b.dataset.val; const y = window.scrollY; route(); window.scrollTo(0, y); });
  if (tab === 'evenements' && id) bindForm(id);
  if (!document.body.dataset.keep) window.scrollTo(0, 0);
}

fetch('data/club.json').then(r => r.json()).then(d => { D = d; EVENTS = buildEvents(); route(); })
  .catch(() => { $app.innerHTML = '<p>Impossible de charger les données du club.</p>'; });
window.addEventListener('hashchange', route);
