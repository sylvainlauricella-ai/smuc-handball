# SMUC Handball

Application officielle de la section handball du SMUC : informations générales, équipes et espace bénévoles.

## Structure
- `index.html`, `style.css`, `app.js` : application statique (aucune dépendance)
- `data/club.json` : tous les contenus (actualités, événements, équipes, bénévoles)

## Mettre à jour les informations
Modifier uniquement `data/club.json`. Les champs « À compléter » sont des espaces réservés à remplacer par les vraies informations du club.

## Lancer en local
```
python3 -m http.server 8000
```
puis ouvrir http://localhost:8000

## Mise à jour automatique FFHandball

Le script `scripts/update_ffhb.py` lit ffhandball.fr (comité des Bouches-du-Rhône + Nationale 3) et écrit `data/ffhb.json` (matchs, résultats, classements du SMUC). Le workflow GitHub Actions `maj-ffhb.yml` l'exécute chaque jour vers 6h et peut être lancé à la main (onglet Actions). Changement de saison : modifier `BASE` dans le script.
