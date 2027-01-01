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

## Captures réelles

![Landing HEMLÉ](public/captures/landing-1440.png)

![Tableau de bord 1440 clair](public/captures/dashboard-1440-light.png)

![Tableau de bord 1440 sombre](public/captures/dashboard-1440-dark.png)

![Liste des clients](public/captures/clients-1440-light.png)

![Pipeline commercial](public/captures/pipeline-1440-light.png)

![Tableau de bord 360 clair](public/captures/dashboard-360-light.png)

## Mesures Lighthouse réelles

Mesures effectuées le 1er janvier 2027 sur `https://hemle-crm.vercel.app` avec Lighthouse 13.9.1 et Chromium Headless 159.

Mobile :

| Indicateur | Résultat |
|---|---:|
| Performance | 37/100 |
| Accessibilité | 94/100 |
| Bonnes pratiques | 100/100 |
| SEO | 91/100 |
| FCP | 1.1 s |
| LCP | 7.9 s |
| TBT | 8240 ms |
| CLS | 0.039 |
| Speed Index | 10.1 s |
| Temps interactif | 10.2 s |

Ordinateur :

| Indicateur | Résultat |
|---|---:|
| Performance | 75/100 |
| Accessibilité | 94/100 |
| Bonnes pratiques | 100/100 |
| SEO | 91/100 |
| FCP | 0.3 s |
| LCP | 0.3 s |
| TBT | 600 ms |
| CLS | 0.072 |
| Speed Index | 0.9 s |
| Temps interactif | 1.0 s |

Protocole :

1. Profils Lighthouse mobile par défaut et preset `desktop`.
2. URL testée : `https://hemle-crm.vercel.app`.
3. Résultats bruts conservés dans `public/lighthouse/mobile.json` et `public/lighthouse/desktop.json`.
4. Les captures Playwright sont produites avec les scripts locaux sans réseau simulé.

Limites :

- Une application authentifiée doit d’abord charger les données DummyJSON et les données IndexedDB.
- Les résultats peuvent changer selon la localisation réseau, le cache Vercel, DummyJSON et la machine utilisée.
- Ces chiffres sont ceux d’une exécution réelle; ils ne constituent pas une garantie permanente.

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
