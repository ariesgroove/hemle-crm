# AGENTS.md — HEMLÉ CRM

## Contexte
- Projet d'examen React 2026–2027 pour le CRM fictif **HEMLÉ**.
- Livrable : application React complète, GitHub public et déploiement Vercel.
- Objectif : clients, entreprises, opportunités, devis, produits, tâches, rapports, paramètres et authentification.
- Les données d'initialisation viennent obligatoirement de **DummyJSON** : utilisateurs, produits, paniers, tâches. Écrits simulés non persistants.
- Échéance : 20 janvier 2027 avant 20 h, heure de Dakar. Ne pas modifier cette exigence.

## Pile technique actuelle
- React 19, TypeScript, Vite 8.
- React Router pour les routes publiques/protégées.
- TanStack React Query pour les données distantes.
- Zustand avec persistance pour l'état/session.
- Dexie/IndexedDB pour les données locales volumineuses.
- React Hook Form + Zod pour les formulaires si nécessaires.
- Oxlint pour le lint, TypeScript project build et Vite build.
- API : `https://dummyjson.com`; limiter les appels et gérer loading, erreur, retry et fallback.

## Organisation attendue
- `src/main.tsx` : bootstrap React.
- `src/App.tsx` : routes et composition globale.
- `src/app/` : route protection, layout, navigation, providers et configuration globale.
- `src/features/<domaine>/` : écrans, composants, stores/hooks/services propres à chaque domaine.
- Domaines prévus : `auth`, `dashboard`, `clients`, `companies`, `opportunities`, `quotes`, `products`, `tasks`, `reports`, `settings`.
- `src/components/` : composants UI réutilisables.
- `src/hooks/` : hooks partagés.
- `src/lib/` : API, utilitaires, types, stockage, validation et formatage.
- `public/` : favicon et médias statiques.
- Conserver les responsabilités séparées : vues, requêtes, mutations, règles métier et persistance.

## Routes et interfaces
Implémenter au moins 17 interfaces :
1. landing publique
2. connexion
3. tableau de bord
4. liste clients
5. fiche client
6. création/modification client
7. liste entreprises
8. fiche entreprise
9. pipeline Kanban
10. fiche opportunité
11. liste devis
12. détail/édition devis
13. catalogue produits
14. tâches et agenda
15. analyses/rapports
16. paramètres/profil
17. 404

Ajouter une interface 403 protégée. Toutes les routes métier doivent être directes, protégées et relancées correctement sur Vercel via `vercel.json`.

## Contrats attendus
- Authentification DummyJSON JWT ; session persistée, vérifiée, renouvelée et déconnectée proprement.
- Rôles `admin` et `commercial`, issus du compte API. L'admin accède aux actions globales; le commercial reste limité.
- Conserver les filtres, tris, pagination et retour contextuel dans l'URL ou des préférences persistantes.
- Tableaux : recherche, filtres combinables, tri, pagination, sélection simple/groupée, actions confirmées et colonnes configurables.
- Export CSV : périmètre explicite, compte, colonnes ordonnées, aperçu, annulation/téléchargement, échappement des formules.
- Médias : aperçu, remplacement, téléchargement, suppression, type/nom/taille; limites, quota et erreurs explicites.
- Exposer loading, empty, error, retry et partial success pour les écrans, tableaux, fiches, graphiques et exports.

## Règles métier
- Toute opportunité a un client valide, un montant `> 0` et une probabilité comprise entre 0 et 100.
- La valeur pondérée vaut `montant × probabilité / 100`.
- Gagné/Perdu sont terminaux : une réouverture doit être explicite.
- Un devis contient au moins un produit, une quantité positive, des remises bornées et des totaux recalculés.
- Un client lié à une opportunité active ne peut être supprimé sans résolution préalable.
- Éviter les doublons, rafraîchir les données dérivées après chaque mutation et vérifier les liens entre entités.
- Les actions importantes ajoutent un historique `{ objet, action, date, auteur }`.
- Toute écriture locale doit survivre au rechargement. Les suppressions ne doivent pas être annulées par une nouvelle synchronisation API.
- Les erreurs d'écriture ne doivent jamais afficher un faux succès.

## Qualité attendue
- TypeScript strict, composants lisibles, pas de logique métier dupliquée ni de résultats métier codés en dur.
- Respect des 360, 768 et 1440 px, thèmes clair/sombre, navigation clavier/tactile, contraste WCAG 2.2 AA et focus visible.
- Lazy loading des routes/médias, skeletons adaptés, animations maîtrisées et `prefers-reduced-motion`.
- Aucun écran obligatoire vide, aucune fonction annoncée sans implémentation.
- Tests ciblés : auth des deux rôles, permissions, persistance, CRUD clients, pipeline, devis, filtres, bulk actions, exports, médias et panne réseau.
- Mesurer les performances mobile/desktop et documenter la méthode dans le README.
- Maintenir les routes actuelles `/connexion`, `/tableau-de-bord`, `/403`, `/administration` et éviter les régressions.

## Consignes pour tout agent/IA
- Lire le cahier des charges et le code avant toute modification; faire des changements précis et vérifier l'ensemble du parcours affecté.
- Utiliser les conventions existantes; ne pas réorganiser l'arborescence sans besoin.
- Préférer les composants réutilisables et les stores/services existants avant d'en ajouter.
- N'utiliser aucune donnée personnelle réelle ni secret; ne jamais commiter de jeton.
- Après chaque modification exécuter au minimum `npm run build` et `npm run lint`; ajouter des tests sur les règles nouvellement introduites.
- Vérifier les écritures locales après rechargement et les accès directs aux routes déployées.
- Mettre à jour directement le README si les commandes, comptes de démonstration, limites ou résultats de vérification changent.

## Exigences complémentaires
- Pipeline : colonnes Prospect, Qualifié, Proposition, Gagné, Perdu ; glisser-déposer avec une alternative accessible.
- Navigation : méga-menu (Pilotage, Clients, Commerce, Organisation), recherche globale au clavier, notifications, fils d'Ariane.
- Tableau de bord : au moins 4 indicateurs calculés, graphiques, filtres, alertes, actions rapides.
- Au moins 3 actions groupées.
- Devis : aperçu imprimable ou PDF ; les montants ne sont pas des ventes encaissées.
- Landing : identité HEMLÉ (« La confiance au cœur de chaque vente. »), captures réelles, FAQ, favicon, SEO, mention académique, animation de fond, aucun faux témoignage.
- Connexion : afficher les deux comptes de démonstration.
- Un double clic ne doit pas créer de doublon.

## Communication
- Répondre en français, simplement.
- Traiter une fonctionnalité à la fois, annoncer le plan et expliquer le code.