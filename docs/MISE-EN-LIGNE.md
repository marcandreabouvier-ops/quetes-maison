# Mise en ligne

## 1. Firebase (une fois, environ 10 minutes)

1. Sur [console.firebase.google.com](https://console.firebase.google.com), **Créer un projet** nommé `quetes-maison`. Google Analytics n'est pas utile.
2. **Authentication** > Commencer > **Google** > Activer, choisir l'adresse d'assistance, Enregistrer.
3. **Authentication** > Paramètres > **Domaines autorisés** > Ajouter `quetes.marcandrea.fr`.
4. **Firestore Database** > Créer une base > mode **production**, emplacement `europe-west9 (Paris)`.
5. **Firestore** > **Règles** : coller le contenu de `firestore.rules` avec les adresses Gmail de la famille, puis Publier.
6. Paramètres du projet (roue dentée) > **Vos applications** > icône Web `</>` > nom `Quêtes` (sans Hosting) > copier l'objet `firebaseConfig` dans `src/firebase-config.js`.

Ces valeurs ne sont pas secrètes : ce sont les règles Firestore qui protègent les données.

## 2. Domaine

Chez le registrar de `marcandrea.fr`, ajouter un enregistrement DNS :

| Type | Nom | Valeur |
| --- | --- | --- |
| CNAME | `quetes` | `marcandreabouvier-ops.github.io.` |

## 3. GitHub Pages

Settings > Pages : source **GitHub Actions**, domaine personnalisé `quetes.marcandrea.fr`, puis **Enforce HTTPS** une fois le certificat prêt.
Chaque push sur `main` reconstruit et publie le site.
