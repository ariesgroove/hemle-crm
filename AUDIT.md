# Audit du cahier des charges

| Exigence | fait, partiel ou manquant | Fichiers | Correction à faire |
|---|---|---|---|
| Landing publique | partiel | `src/features/landing/LandingPage.tsx`, `index.html` | Remplacer les aperçus CSS par au moins une capture réelle du CRM. |
| Landing : logo, identité, navigation, FAQ, SEO, favicon | fait | `src/features/landing/LandingPage.tsx`, `public/favicon.svg`, `index.html` | Aucun blocage principal. |
| Landing : animation de fond maîtrisée | fait | `src/features/landing/LandingPage.tsx`, `src/index.css` | Aucun blocage principal. |
| Connexion avec deux comptes | fait | `src/features/auth/LoginPage.tsx` | Aucun blocage principal. |
| Authentification JWT, expiration, refresh, déconnexion | partiel | `src/features/auth/authStore.ts`, `src/app/ProtectedRoute.tsx` | Tester réellement expiration et refresh, puis gérer séparément réseau, 401 et 403. |
| Rôles admin/commercial | partiel | `src/features/auth/authStore.ts`, `src/app/ProtectedRoute.tsx` | Ajouter des tests vérifiant chaque route réservée et les actions administrateur. |
| Tableau de bord avec 4 indicateurs | fait | `src/features/dashboard/DashboardPage.tsx` | Aucun blocage principal. |
| Tableau de bord : graphiques | partiel | `src/features/dashboard/DashboardPage.tsx` | Ajouter au moins un graphique réel avec légende et alternative textuelle. |
| Tableau de bord : dossiers, tâches, alertes, actions rapides | fait | `src/features/dashboard/DashboardPage.tsx` | Aucun blocage principal. |
| Filtres du tableau de bord | fait | `src/features/dashboard/DashboardPage.tsx` | Aucun blocage principal. |
| Liste clients complète | fait | `src/features/clients/ClientsPage.tsx`, `src/components/DataTable.tsx` | Aucun blocage principal. |
| Fiche client | fait | `src/features/clients/ClientDetailPage.tsx` | Aucun blocage principal visible. |
| Création/modification client | partiel | `src/features/clients/ClientFormPage.tsx` | Valider la navigation interne avec saisies non enregistrées, pas seulement `beforeunload`; tester les doublons. |
| Suppression client active | manquant | `src/features/clients/ClientDetailPage.tsx`, `src/features/clients/clientRepository.ts` | Empêcher la suppression si une opportunité active est liée; demander la résolution préalable. |
| Liste entreprises | fait | `src/features/companies/CompaniesPage.tsx` | Aucun blocage principal visible. |
| Fiche entreprise | fait | `src/features/companies/CompanyDetailPage.tsx` | Aucun blocage principal visible. |
| Pipeline Kanban interactif | fait | `src/features/opportunities/PipelinePage.tsx` | Aucun blocage principal visible. |
| Alternative clavier complète du pipeline | partiel | `src/features/opportunities/PipelinePage.tsx` | Ajouter Gagné/Perdu au menu clavier avec réouverture explicite plutôt que passage direct terminal. |
| Filtres pipeline et totaux | fait | `src/features/opportunities/PipelinePage.tsx` | Aucun blocage principal visible. |
| Fiche opportunité | fait | `src/features/opportunities/OpportunityDetailPage.tsx` | Aucun blocage principal visible. |
| Création/modification opportunité | fait | `src/features/opportunities/OpportunityFormPage.tsx` | Aucun blocage principal visible. |
| Probabilité 0–100 et montant positif | fait | `src/features/opportunities/OpportunityFormPage.tsx` | Aucun blocage principal visible. |
| Valeur pondérée | fait | `src/features/opportunities/opportunityRepository.ts` | Aucun blocage principal visible. |
| Gagné/Perdu terminaux | fait | `src/features/opportunities/opportunityRepository.ts` | Aucun blocage principal visible. |
| Liste devis | fait | `src/features/quotes/QuotesPage.tsx`, `src/components/DataTable.tsx` | Aucun blocage principal visible. |
| Détail/édition devis | fait | `src/features/quotes/QuoteDetailPage.tsx`, `src/features/quotes/quoteRepository.ts` | Aucun blocage principal visible. |
| Remises bornées | fait | `src/features/quotes/QuoteDetailPage.tsx` | Aucun blocage principal visible. |
| Export/PDF devis | partiel | `src/features/quotes/QuoteDetailPage.tsx` | L’impression existe, mais aucun PDF téléchargé n’est proposé. |
| Catalogue produits | fait | `src/features/products/ProductsPage.tsx`, `src/features/products/productRepository.ts` | Aucun blocage principal visible. |
| Association produit à devis | fait | `src/features/products/ProductsPage.tsx`, `src/features/quotes/quoteRepository.ts` | Aucun blocage principal visible. |
| Tâches liste/calendrier | fait | `src/features/tasks/TasksPage.tsx` | Aucun blocage principal visible. |
| Création/modification/accomplissement tâches | fait | `src/features/tasks/TasksPage.tsx`, `src/features/tasks/taskRepository.ts` | Aucun blocage principal visible. |
| Analyses graphiques | fait | `src/features/reports/AnalysesPage.tsx` | Aucun blocage principal visible. |
| Export des rapports filtrés | partiel | `src/features/reports/AnalysesPage.tsx` | Tester l’échappement, les filtres, les accents et les périmètres. |
| Paramètres/profil | fait | `src/features/settings/SettingsPage.tsx` | Aucun blocage principal visible. |
| Thème clair/sombre | partiel | `src/features/settings/preferences.ts`, `src/index.css` | Revoir explicitement tous les écrans en thème sombre. |
| Densité et préférences persistantes | fait | `src/features/settings/SettingsPage.tsx`, `src/features/settings/preferences.ts` | Aucun blocage principal visible. |
| Réinitialisation préférences/données séparée | fait | `src/features/settings/SettingsPage.tsx` | Aucun blocage principal visible. |
| 404 | fait | `src/app/StatusPages.tsx`, `src/App.tsx` | Aucun blocage principal visible. |
| 403 | fait | `src/app/StatusPages.tsx`, `src/app/ProtectedRoute.tsx` | Aucun blocage principal visible. |
| Méga-menu/navigation active | fait | `src/app/Layout.tsx` | Aucun blocage principal visible. |
| Recherche globale au clavier | partiel | `src/app/Layout.tsx` | Inclure les produits, entreprises et tâches parmi les résultats. |
| Notifications avec compteur | fait | `src/app/Layout.tsx` | Aucun blocage principal visible. |
| Fil d’Ariane | fait | `src/app/Layout.tsx` | Aucun blocage principal visible. |
| Tableaux : recherche, filtres, tri, pagination | fait | `src/components/DataTable.tsx` | Aucun blocage principal visible. |
| Tableaux : colonnes visibles/ordre | fait | `src/components/DataTable.tsx` | Actif sur les tables qui transmettent `tableKey`; étendre si nécessaire. |
| Sélection page/tous les résultats | partiel | `src/components/DataTable.tsx`, `src/features/quotes/QuotesPage.tsx` | Actif principalement sur les devis; étendre aux autres listes. |
| Au moins trois actions groupées | partiel | `src/features/quotes/QuotesPage.tsx` | Ajouter des actions plus variées et étendre aux principales listes. |
| Actions groupées confirmées | partiel | `src/features/quotes/QuotesPage.tsx` | Tester nombre, périmètre, échecs et reprise isolée. |
| Export CSV avec périmètre/aperçu/colonnes | partiel | `src/components/CsvExportModal.tsx`, `src/features/quotes/QuotesPage.tsx` | Fournir le modal sur clients, opportunités, tâches et rapports. |
| Neutralisation des formules CSV | fait | `src/components/CsvExportModal.tsx`, `src/features/reports/AnalysesPage.tsx` | Aucun blocage principal visible. |
| Persistance données Dexie | fait | `src/lib/db.ts` | Aucun blocage principal visible. |
| Médias indexés | fait | `src/features/media/mediaRepository.ts`, `src/lib/db.ts` | Aucun blocage principal visible. |
| Médias : limites/quota | fait | `src/features/media/mediaRepository.ts` | Aucun blocage principal visible. |
| Médias : aperçus image/PDF/audio/vidéo | fait | `src/features/media/MediaManager.tsx` | Aucun blocage principal visible. |
| Avatar client dédié | partiel | `src/features/clients/ClientFormPage.tsx`, `src/features/media/MediaManager.tsx` | Remplacer l’URL actuelle par un avatar via le gestionnaire IndexedDB. |
| Historique persistant | fait | `src/features/history/historyRepository.ts`, `src/features/history/HistoryList.tsx` | Aucun blocage principal visible. |
| Historique après chaque mutation | partiel | `src/features/clients/clientRepository.ts`, `src/features/opportunities/opportunityRepository.ts`, `src/features/quotes/quoteRepository.ts`, `src/features/tasks/taskRepository.ts` | Uniformiser la création des entrées pour toutes les mutations identifiables. |
| Double clic sans doublon | partiel | `src/features/clients/ClientFormPage.tsx`, `src/features/quotes/QuoteDetailPage.tsx`, `src/features/tasks/TasksPage.tsx` | Ajouter un verrou global ou une protection robuste des soumissions concurrentes. |
| Responsive 360 px | partiel | `src/index.css` | Aucun test navigateur réel ni capture documentée. |
| Responsive 768/1440 px | partiel | `src/index.css` | Aucune recette responsive documentée ni mesure visible. |
| Clavier/tactile/focus | partiel | `src/app/Layout.tsx`, `src/index.css` | Vérifier pièges de focus, fermeture clavier des modales et alternative à tous les survols. |
| WCAG contraste AA | partiel | `src/index.css` | Mesurer réellement le contraste et corriger les états insuffisants. |
| `prefers-reduced-motion` | fait | `src/index.css` | Aucun blocage principal visible. |
| Lazy loading des routes | fait | `src/App.tsx`, `src/app/RouteFallback.tsx` | Aucun blocage principal visible. |
| Skeleton/loading/erreur/retry | fait | `src/app/RouteFallback.tsx`, écrans métier | Aucun blocage principal visible. |
| Partial success | manquant | `src/features/quotes/QuotesPage.tsx` | Ajouter un mécanisme persistant distinguant succès, échecs et reprise isolée. |
| Médias : rejet format/vide/volume/quota | fait | `src/features/media/mediaRepository.ts` | Aucun blocage principal visible. |
| Données locales invalides/quota global | partiel | `src/features/settings/SettingsPage.tsx`, `src/lib/db.ts` | Détecter les données Dexie invalides/corrompues et afficher un retry explicite. |
| Routes directes Vercel | fait | `vercel.json` | Aucun blocage principal visible. |
| Déploiement Vercel accessible | manquant | `vercel.json`, `README.md` | Ajouter une URL vérifiée et documenter l’accès public. |
| GitHub public | manquant | Aucun fichier local ne le prouve | Vérifier le dépôt public et ajouter les liens au README ou à la transmission. |
| README complet | fait | `README.md` | Aucun blocage principal visible. |
| Mesures de performance réelles | manquant | `README.md` | Ajouter LCP, CLS, TBT/INP, taille du bundle et protocole mobile/desktop avec résultats. |
| Captures pertinentes README/dépôt | manquant | `README.md` | Ajouter les captures réelles et les intégrer au README. |
| Tests auth deux rôles/permissions | manquant | Aucun fichier de test | Installer/configurer un framework et couvrir les parcours des deux rôles. |
| Tests CRUD/persistance/pipeline/devis | manquant | Aucun fichier de test | Ajouter les tests métier ciblés et les tests IndexedDB. |
| Tests filtres/bulk/export/médias/réseau | manquant | Aucun fichier de test | Ajouter les tests des filtres, sélections, exports, médias et panne réseau. |
| Test responsive/navigation clavier | manquant | Aucun fichier de test | Ajouter une procédure/revue automatisée ou manuelle vérifiable. |
| Administration dédiée | manquant | `src/App.tsx` | Remplacer `/administration` par une vraie page réservée aux actions globales. |
| Dossiers récents cohérents | partiel | `src/features/dashboard/DashboardPage.tsx` | Vérifier le recalcul après mutations et la cohérence des horodatages. |
| Données métier issues uniquement de DummyJSON | partiel | `src/features/opportunities/opportunityRepository.ts`, `src/features/tasks/taskRepository.ts` | Distinguer les champs réels DummyJSON des champs locaux construits; éviter les fausses valeurs métier. |
| Éviter les valeurs factices | partiel | `src/features/landing/LandingPage.tsx`, `src/features/dashboard/DashboardPage.tsx` | Étiqueter les aperçus landing comme exemples visuels et ne pas les présenter comme résultats réels. |

## 5 priorités

1. **Tests réels** : ajouter une suite couvrant auth/permissions, CRUD, persistance, pipeline, devis, exports, médias et panne réseau.
2. **Règles métier bloquantes** : empêcher la suppression d’un client actif, verrouiller les transitions terminales et garantir le doublon et la reprise.
3. **Actions transverses** : étendre les bulk actions, sélections globales et CSV à tous les écrans principaux.
4. **Administration et preuves de livraison** : créer une vraie page `/administration`, vérifier Vercel/GitHub public et ajouter les captures.
5. **Preuves qualité/performance** : mesurer 360/768/1440, WCAG AA, clavier, Lighthouse, puis enregistrer les résultats dans le README.
