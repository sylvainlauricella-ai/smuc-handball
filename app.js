const $app = document.getElementById('app');
let D = null;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MOIS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const dbox = d => { const x = new Date(d + 'T12:00:00'); return `<div class="dbox"><b>${x.getDate()}</b><span>${MOIS[x.getMonth()]} ${x.getFullYear()}</span></div>`; };
const todo = t => /compléter/i.test(t) ? '<span class="todo">À compléter</span>' : esc(t);

function infos() {
  const c = D.club;
  const evts = [...D.evenements].sort((a, b) => a.date.localeCompare(b.date));
  return `<section class="hero"><h1>${esc(c.nom)}</h1><p>${esc(c.presentation)}</p></section>
  <h2>Actualités</h2>
  <div class="grid">${D.actualites.map(a => `<article class="card"><span class="date">${new Date(a.date + 'T12:00:00').toLocaleDateString('fr-FR', {day:'numeric',month:'long',year:'numeric'})}</span><h3>${esc(a.titre)}</h3><p>${esc(a.texte)}</p></article>`).join('')}</div>
  <h2>Prochains événements</h2>
  <ul class="list">${evts.map(e => `<li class="row">${dbox(e.date)}<div class="grow"><strong>${esc(e.titre)}</strong><br><small>${esc(e.type)} · ${todo(e.lieu)}</small></div></li>`).join('')}</ul>
  <h2>Infos pratiques</h2>
  <div class="grid">${D.infos.map(i => `<div class="card"><h3>${esc(i.titre)}</h3><p>${esc(i.texte)}</p>${i.lien ? `<p><a href="${esc(i.lien)}" target="_blank" rel="noopener">Ouvrir le document</a></p>` : ''}</div>`).join('')}</div>
  <h2>Contact</h2>
  <div class="card"><dl><dt>Email</dt><dd><a href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a></dd><dt>Téléphone</dt><dd>${esc(c.contact.telephone)}</dd><dt>Adresse</dt><dd>${esc(c.contact.adresse)}</dd></dl></div>
  <h2>Responsables</h2>
  <div class="grid">${c.responsables.map(r => `<div class="card"><span class="tag">${esc(r.role)}</span><h3>${esc(r.nom)}</h3>${r.tel ? `<p><a href="tel:${esc(r.tel.replace(/ /g,''))}">${esc(r.tel)}</a></p>` : ''}${r.email ? `<p><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>` : ''}</div>`).join('')}</div>
  <p class="date" style="margin-top:1rem">Source : <a href="${esc(c.source)}">smuc.fr</a></p>`;
}

let filtre = 'Tous';
function equipes() {
  const cats = ['Tous', ...new Set(D.equipes.map(e => e.categorie))];
  const list = D.equipes.filter(e => filtre === 'Tous' || e.categorie === filtre);
  return `<section class="hero"><h1>Nos équipes</h1><p>Entraînements, matchs et staff de chaque équipe.</p></section>
  <div class="filters" role="group" aria-label="Filtrer par catégorie">${cats.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === filtre}">${esc(c)}</button>`).join('')}</div>
  <div class="grid">${list.map(e => `<a class="card" style="text-decoration:none;color:inherit" href="#/equipes/${esc(e.id)}"><span class="tag">${esc(e.categorie)}</span><h3>${esc(e.nom)}</h3><p>Coach : ${todo(e.coach)}</p></a>`).join('')}</div>`;
}

function equipe(id) {
  const e = D.equipes.find(x => x.id === id);
  if (!e) return `<p>Équipe introuvable.</p><a href="#/equipes">Retour</a>`;
  const m = [...e.matchs].sort((a, b) => a.date.localeCompare(b.date));
  return `<a class="back" href="#/equipes">← Toutes les équipes</a>
  <h2 style="margin-top:.5rem">${esc(e.nom)} <span class="tag">${esc(e.categorie)}</span></h2>
  <div class="card"><dl><dt>Coach</dt><dd>${todo(e.coach)}</dd></dl></div>
  <h2>Entraînements</h2>
  <ul class="list">${e.entrainements.map(t => `<li class="row"><div class="grow"><strong>${todo(t.jour)}</strong> ${esc(t.heure)}<br><small>${esc(t.lieu)}</small></div></li>`).join('')}</ul>
  <h2>Matchs</h2>
  ${m.length ? `<ul class="list">${m.map(x => `<li class="row">${dbox(x.date)}<div class="grow"><strong>${esc(x.adversaire)}</strong><br><small>${esc(x.lieu)} ${esc(x.heure)}</small></div><strong>${esc(x.score || '')}</strong></li>`).join('')}</ul>` : '<p class="todo">Calendrier à compléter</p>'}
  <h2>Effectif</h2>
  ${e.effectif.length ? `<div class="grid">${e.effectif.map(j => `<div class="card"><strong>${esc(j.nom)}</strong><p>${esc(j.poste)}</p></div>`).join('')}</div>` : '<p class="todo">Effectif à compléter</p>'}`;
}

function benevoles() {
  const b = D.benevoles;
  return `<section class="hero"><h1>Espace bénévoles</h1><p>${esc(b.intro)}</p></section>
  <h2>S'inscrire à un match</h2>
  <p>Choisissez un match et la mission qui vous convient.</p>
  <p><a class="btn" href="#/inscriptions">Voir les matchs et s'inscrire</a></p>
  <h2>Les missions</h2>
  <div class="grid">${b.missions.map(m => `<div class="card"><h3>${esc(m.nom)}</h3><p>${esc(m.detail)}</p></div>`).join('')}</div>
  <h2>Documents</h2>
  <ul class="list">${b.documents.map(d => `<li class="row"><div class="grow">${esc(d.titre)}</div>${d.url ? `<a class="btn alt" href="${esc(d.url)}">Ouvrir</a>` : '<span class="todo">Bientôt disponible</span>'}</li>`).join('')}</ul>
  <p style="margin-top:1.5rem">Une question ? <a href="mailto:${esc(b.contact)}">${esc(b.contact)}</a></p>`;
}


let MINE = {};
const mine = () => MINE;
const saveMine = o => { MINE = o; };
const fmtLong = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', {weekday:'long',day:'numeric',month:'long',year:'numeric'});
const sortedMatchs = () => [...D.matchs].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));

function inscriptions() {
  const m = mine();
  return `<section class="hero"><h1>Inscriptions bénévoles</h1><p>Un match à domicile, une petite équipe de bénévoles. Choisissez un match pour voir les missions et vous inscrire.</p></section>
  <h2>Prochains matchs</h2>
  <ul class="list">${sortedMatchs().map(x => {
    const total = x.missions.reduce((s, y) => s + y.places, 0);
    return `<li><a class="row" style="text-decoration:none;color:inherit" href="#/inscriptions/${esc(x.id)}">${dbox(x.date)}<div class="grow"><strong>${esc(x.equipe)} · ${todo(x.adversaire)}</strong><br><small>${esc(x.heure)} · ${todo(x.lieu)}</small></div><span class="places">${total} places</span>${m[x.id] ? '<span class="tag">Inscrit</span>' : '<span class="btn">S\'inscrire</span>'}</a></li>`;
  }).join('')}</ul>`;
}

function inscription(id) {
  const x = D.matchs.find(y => y.id === id);
  if (!x) return `<p>Match introuvable.</p><a href="#/inscriptions">Retour</a>`;
  const done = mine()[id];
  return `<a class="back" href="#/inscriptions">← Tous les matchs</a>
  <h2 style="margin-top:.5rem">${esc(x.equipe)} · ${todo(x.adversaire)}</h2>
  <p class="date">${esc(fmtLong(x.date))} à ${esc(x.heure)} · ${todo(x.lieu)}</p>
  ${done ? `<div class="card ok" role="status"><h3>Demande enregistrée</h3><p>Merci ${esc(done.nom)}. Votre message d'inscription (${esc(done.missions.join(', '))}) a été préparé dans votre messagerie. Si vous ne l'avez pas envoyé, rouvrez le formulaire ci-dessous.</p></div>` : ''}
  <form id="form" class="card form" novalidate>
    <fieldset><legend>Missions disponibles</legend>
      ${x.missions.map((y, i) => `<label class="check"><input type="checkbox" name="mission" value="${esc(y.mission)}"><span><strong>${esc(y.mission)}</strong><br><small>${y.places} place${y.places > 1 ? 's' : ''} à pourvoir</small></span></label>`).join('')}
    </fieldset>
    <label>Nom et prénom<input name="nom" required autocomplete="name"></label>
    <label>Téléphone<input name="tel" type="tel" required autocomplete="tel"></label>
    <label>Email<input name="email" type="email" autocomplete="email"></label>
    <label>Message (facultatif)<textarea name="msg" rows="3"></textarea></label>
    <p id="err" class="err" role="alert" hidden></p>
    <button class="btn" type="submit">Envoyer mon inscription</button>
    <p class="note">Le bouton ouvre un email pré-rempli à ${esc(D.benevoles.contact)}. Un responsable confirme ensuite votre place.</p>
  </form>`;
}

function bindForm(id) {
  const f = document.getElementById('form'); if (!f) return;
  const x = D.matchs.find(y => y.id === id);
  f.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(f), missions = fd.getAll('mission'), nom = (fd.get('nom') || '').trim(), tel = (fd.get('tel') || '').trim();
    const err = document.getElementById('err');
    if (!missions.length || !nom || !tel) { err.hidden = false; err.textContent = 'Choisissez au moins une mission et renseignez votre nom et votre téléphone.'; return; }
    err.hidden = true;
    const body = `Bonjour,\n\nJe souhaite m'inscrire comme bénévole.\n\nMatch : ${x.equipe} · ${x.adversaire}\nDate : ${fmtLong(x.date)} à ${x.heure}\nLieu : ${x.lieu}\nMission(s) : ${missions.join(', ')}\n\nNom : ${nom}\nTéléphone : ${tel}\nEmail : ${fd.get('email') || ''}\n${fd.get('msg') ? '\nMessage : ' + fd.get('msg') + '\n' : ''}\nMerci !`;
    const o = mine(); o[id] = { nom, missions }; saveMine(o);
    location.href = `mailto:${D.benevoles.contact}?subject=${encodeURIComponent('Bénévolat ' + x.equipe + ' le ' + x.date)}&body=${encodeURIComponent(body)}`;
    setTimeout(route, 400);
  };
}

function route() {
  if (!D) return;
  const [, tab = 'infos', id] = (location.hash || '#/infos').split('/');
  const view = tab === 'equipes' ? (id ? equipe(id) : equipes()) : tab === 'benevoles' ? benevoles() : tab === 'inscriptions' ? (id ? inscription(id) : inscriptions()) : infos();
  $app.innerHTML = view;
  document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab) || a.removeAttribute('aria-current'));
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => { filtre = b.dataset.cat; route(); });
  if (tab === 'inscriptions' && id) bindForm(id);
  window.scrollTo(0, 0);
}

fetch('data/club.json').then(r => r.json()).then(d => {
  D = d;
  document.getElementById('foot-contact').textContent = `${d.club.nom} · ${d.club.contact.email}`;
  route();
}).catch(() => { $app.innerHTML = '<p>Impossible de charger les données du club.</p>'; });
window.addEventListener('hashchange', route);
