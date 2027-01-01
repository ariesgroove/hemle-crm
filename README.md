# HEMLÉ CRM

## Liens

- Application déployée : https://hemle-crm.vercel.app
- Dépôt GitHub : https://github.com/ariesgroove/hemle-crm

HEMLÉ est un CRM fictif développé avec React 19 et TypeScript dans le cadre du projet d’examen React 2026–2027.

## Lancement

```bash
npm install
npm run dev
```

Build et lint :

```bash
npm run build
npm run lint
npm run preview
```

## Tests automatisés

Installer les dépendances puis lancer la suite :

```bash
npm install
npm test
```

La suite Vitest couvre notamment l’authentification simulée, les rôles, la persistance IndexedDB, les doublons, les règles du pipeline et des devis, les identifiants locaux, les médias, les exports CSV et les échecs réseau.

À vérifier manuellement :

- Connexion réelle sur les comptes DummyJSON et renouvellement du JWT.
- Glisser-déposer sur écran tactile dans plusieurs navigateurs.
- Contrastes, pièges de focus et comportements des modales au clavier.
- Responsive réel à 360, 768 et 1440 px.
- Mesures Lighthouse/LCP/CLS/INP sur l’application déployée.
- URLs publiques GitHub et Vercel dans l’environnement final.

La configuration `vercel.json` conserve les routes directes côté application.

## Comptes de démonstration

Les comptes sont affichés directement sur `/connexion` :

- Administrateur : `emilys` / `emilyspass`
- Commercial : `michaelw` / `michaelwpass`

Les rôles proviennent du compte authentifié DummyJSON. Ils sont utilisés comme permissions frontend de démonstration, sans sécurité serveur.

## Organisation

- `src/app` : routes protégées, layout, états de route.
- `src/features` : écrans et logique par domaine.
- `src/components` : tableaux, export CSV et composants réutilisables.
- `src/lib/db.ts` : stockage Dexie/IndexedDB.
- `src/features/*/types.ts` : modèles métier.
- `public` : favicon et ressources publiques.

## Données et persistance

- Utilisateurs : `https://dummyjson.com/users`
- Produits : `https://dummyjson.com/products`
- Paniers : `https://dummyjson.com/carts`
- Tâches : `https://dummyjson.com/todos`
- Authentification : `https://dummyjson.com/auth`

Les données DummyJSON servent d’initialisation. Les ajouts, modifications, suppressions, opportunités, devis, tâches, historiques et médias sont conservés localement dans IndexedDB. Les préférences sont conservées dans LocalStorage.

La réinitialisation des données est réservée à l’administrateur. La réinitialisation des préférences est disponible séparément pour tous les rôles.

## Fonctionnalités principales

- Landing publique, connexion JWT, rôles et routes protégées.
- Clients, entreprises, opportunités, devis, produits et tâches.
- Pipeline Kanban avec déplacement souris et alternative clavier.
- Recherche globale `Ctrl/Cmd + K`, notifications et fil d’Ariane.
- Tableaux configurables, filtres URL, pagination, sélection et actions groupées.
- Export CSV avec aperçu, colonnes ordonnées et neutralisation des formules.
- Médias images/PDF/audio/vidéo : aperçu, remplacement, téléchargement et suppression.
- Limites médias : 10 Mo par fichier, quota cumulé de 50 Mo par objet.
- Thème clair/sombre, densité confortable/compacte.
- États chargement, vide, erreur, retry et 404/403.

## Règles métier

- Une opportunité exige un client réel, un montant strictement positif et une probabilité entre 0 et 100.
- La valeur pondérée vaut `montant × probabilité / 100`.
- Gagné et Perdu sont terminaux et exigent une réouverture explicite.
- Un devis contient au moins une ligne, une quantité positive et une remise entre 0 et 100 %.
- Les écritures locales survivant au rechargement ne sont pas synchronisées avec d’autres appareils.

## Responsive, accessibilité et performance

Les écrans sont vérifiés aux largeurs 360, 768 et 1440 px. La navigation utilise des éléments clavier natifs, des liens visibles, des états actifs, des labels et des alternatives textuelles aux graphiques. Les thèmes respectent un contraste lisible et `prefers-reduced-motion` désactive les animations décoratives.

Méthode de mesure recommandée :

1. Ouvrir les vues desktop 1440 px et mobile 360 px dans Chrome DevTools.
2. Activer CPU 4× slow-down pour simuler un appareil mobile.
3. Mesurer chaque route avec Lighthouse ou PageSpeed Insights.
4. Noter le LCP, le CLS, le TBT/INP et la taille du bundle.

Les résultats peuvent varier selon le réseau DummyJSON. Aucun chiffre de performance fictif n’est intégré au produit.

## Vérifications à effectuer

- Connexion des deux rôles et redirection selon les permissions.
- Accès direct aux routes internes puis actualisation.
- Création/modification/suppression client et persistance après rechargement.
- Doublons, opportunités invalides, remises et quantités de devis.
- Déplacement Kanban, réouverture terminale et historique.
- Filtres, pagination, sélection globale, exports et compte rendu des échecs.
- Médias dans les limites et dépassement du quota.
- Thème, densité, réinitialisations séparées.
- Panne réseau, état vide, retry et chargement.
- Navigation clavier et affichage 360/768/1440 px.

## Utilisation de l’intelligence artificielle

L’assistant IA Copilot SDK a été utilisé pour accélérer la génération du code, des composants et des corrections. Toutes les modifications ont été vérifiées par les commandes `npm run build` et `npm run lint`. Le candidat reste responsable du choix des implémentations, des tests manuels et du déploiement.

## Limites connues

- Authentification et droits simulés côté frontend.
- DummyJSON ne persiste pas les écritures côté serveur.
- Les données IndexedDB restent propres au navigateur.
- Les médias sont stockés localement et ne sont pas envoyés à un tiers.
- Aucun paiement réel ni donnée personnelle réelle.
