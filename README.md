# Quêtes de la maison

Un petit jeu cozy en pixel art qui transforme les tâches de la maison en quêtes.
Au centre, le salon ouvert sur la cuisine, dessiné en isométrique. Il se met joliment en désordre quand les quêtes traînent
(linge sur le canapé, jouets par terre, vaisselle, plante qui fane) et redevient net quand on s'y met.

![Le salon en pixel art](docs/apercu.png)

## Ce que fait l'app

- **Quêtes** quotidiennes, récurrentes, principales (avec étapes), secondaires et à durée limitée (bonus si finies à temps).
- **Progression par personne** : XP selon la taille de la quête, niveaux, série de jours, coffres à loot (commun, rare, épique, légendaire), tenues, chapeaux, compagnons, cadres, badges et trophées.
- **La pièce vivante** : chaque quête est liée à un objet ; un clic sur l'objet montre ses quêtes. Un petit cœur coloré montre qui a fait quoi. La lumière suit l'heure de la journée.
- **Récompenses qui se sentent** : confettis en pixels proportionnés à la quête, coups critiques, clés de coffre (5 quêtes = 1 coffre), objectif du jour, feux d'artifice au passage de niveau et à la journée parfaite, ouverture de coffre avec suspense, vibration sur Android. Tout se calme sous « réduire les animations ».
- **Jauge de bien-être familial**, calculée sur l'état de la maison et la régularité de la semaine.
- **Répartition des charges** sur 7 et 30 jours, par personne et par catégorie.
- **App installable** (PWA), utilisable hors ligne, données partagées en temps réel.

## Technique

- JavaScript sans framework, construit avec [Vite](https://vite.dev).
- Tout le pixel art est dessiné en code dans un `<canvas>` de 256 × 212 (projection isométrique, rendu au pixel près, éclairage jour / soir / nuit).
- [Firebase](https://firebase.google.com) : connexion Google et Firestore (cache hors ligne persistant). Les règles de sécurité limitent l'accès aux comptes de la famille.
- Hébergé sur GitHub Pages, déployé à chaque push sur `main`.
- Sans configuration Firebase, l'app tourne en **mode démo** avec les données dans le navigateur.

```bash
npm install
npm run dev      # http://localhost:5173, en mode démo
npm run build    # dans dist/
```

| Fichier | Rôle |
| --- | --- |
| `src/main.js` | Le jeu : règles, interface, sprites et rendu de la pièce |
| `src/firebase.js` | Connexion Google et accès Firestore |
| `src/firebase-config.js` | Config publique du projet Firebase |
| `src/seed.js` | Quêtes de départ |
| `firestore.rules` | Modèle des règles d'accès |
| `public/sw.js` | Service worker (hors ligne) |

La mise en route est décrite dans [docs/MISE-EN-LIGNE.md](docs/MISE-EN-LIGNE.md).
