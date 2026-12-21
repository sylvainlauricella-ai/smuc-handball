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
