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
  <div class="grid">${D.infos.map(i => `<div class="card"><h3>${esc(i.titre)}</h3><p>${esc(i.texte)}</p></div>`).join('')}</div>
  <h2>Contact</h2>
  <div class="card"><dl><dt>Email</dt><dd><a href="mailto:${esc(c.contact.email)}">${esc(c.contact.email)}</a></dd><dt>Téléphone</dt><dd>${esc(c.contact.telephone)}</dd><dt>Adresse</dt><dd>${esc(c.contact.adresse)}</dd></dl></div>`;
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
  const needs = [...b.besoins].sort((a, c) => a.date.localeCompare(c.date));
  return `<section class="hero"><h1>Espace bénévoles</h1><p>${esc(b.intro)}</p></section>
  <h2>Prochains besoins</h2>
  <ul class="list">${needs.map(n => `<li class="row">${dbox(n.date)}<div class="grow"><strong>${esc(n.mission)}</strong><br><small>${esc(n.equipe)}</small></div><span class="places">${n.places} place${n.places > 1 ? 's' : ''}</span><a class="btn" href="mailto:${esc(b.contact)}?subject=${encodeURIComponent('Bénévolat : ' + n.mission + ' le ' + n.date)}">Je m'inscris</a></li>`).join('')}</ul>
  <h2>Les missions</h2>
  <div class="grid">${b.missions.map(m => `<div class="card"><h3>${esc(m.nom)}</h3><p>${esc(m.detail)}</p></div>`).join('')}</div>
  <h2>Documents</h2>
  <ul class="list">${b.documents.map(d => `<li class="row"><div class="grow">${esc(d.titre)}</div>${d.url ? `<a class="btn alt" href="${esc(d.url)}">Ouvrir</a>` : '<span class="todo">Bientôt disponible</span>'}</li>`).join('')}</ul>
  <p style="margin-top:1.5rem">Une question ? <a href="mailto:${esc(b.contact)}">${esc(b.contact)}</a></p>`;
}

function route() {
  if (!D) return;
  const [, tab = 'infos', id] = (location.hash || '#/infos').split('/');
  const view = tab === 'equipes' ? (id ? equipe(id) : equipes()) : tab === 'benevoles' ? benevoles() : infos();
  $app.innerHTML = view;
  document.querySelectorAll('.tabs a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab) || a.removeAttribute('aria-current'));
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('.chip').forEach(b => b.onclick = () => { filtre = b.dataset.cat; route(); });
  window.scrollTo(0, 0);
}

fetch('data/club.json').then(r => r.json()).then(d => {
  D = d;
  document.getElementById('foot-contact').textContent = `${d.club.nom} · ${d.club.contact.email}`;
  route();
}).catch(() => { $app.innerHTML = '<p>Impossible de charger les données du club.</p>'; });
window.addEventListener('hashchange', route);
