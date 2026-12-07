# CollabPlan

Application mobile (et web) pour les créateurs de contenu et influenceurs. Le créateur saisit le détail de chaque collaboration avec une marque. L'application génère une stratégie de publication, place chaque publication dans un agenda avec des rappels, et suit le budget, les paiements, le temps de story engagé, les statistiques, le rapport de fin de campagne et la facture.

## Sources de vérité

- `prototype/collabplan-prototype.html` : maquette interactive validée par la cliente. Elle est la référence pour les écrans, les textes, les couleurs et les règles de calcul. Ouvre-la dans un navigateur et lis son JavaScript : toutes les règles métier y sont déjà codées (fonctions `generatePlan`, `payInfo`, `reminders`, `storyStats`, `splitTime`, `reportData`, `invoiceCalc`).
- `docs/SPEC.md` : cahier des charges détaillé (écrans, modèle de données, règles métier, plan de développement).

En cas de doute entre la maquette et la spec, la spec décrit l'intention et la maquette le comportement attendu. Signale toute contradiction plutôt que de choisir en silence.

## Stack (validée)

La cliente a choisi **Firebase** à la place de Supabase (la spec § 3 décrit encore un schéma Postgres : le transposer en collections Firestore).

- **Mobile** : Expo (React Native) + TypeScript, Expo Router. Routes dans `src/app/`, code hors route dans `src/`. Voir aussi `AGENTS.md` (règles Expo : toujours `npx expo install`, docs versionnées).
- **Backend** : Firebase via le SDK JS `firebase` — Authentication, Cloud Firestore, Cloud Storage. Initialisation dans `src/lib/firebase.ts`, config lue depuis les variables `EXPO_PUBLIC_FIREBASE_*` (`.env.local`, modèle dans `.env.example`).
- **Sécurité** : `firestore.rules` et `storage.rules` à la racine (équivalent du RLS) : chaque utilisateur n'accède qu'à `users/{uid}/…`.
- **Modèle Firestore** : `users/{uid}` (profil, réseaux inclus dans `networks`), `users/{uid}/collaborations/{id}` avec sous-collections `publications` et `payments`, et `users/{uid}/events/{id}` (événements libres de l'agenda). Montants en nombres, durées en secondes, dates `YYYY-MM-DD` en chaîne pour les dates sans heure.
- **Rappels** : notifications locales planifiées (expo-notifications) et Firebase Cloud Messaging pour les rappels de paiement.
- **Stratégie IA** : une Cloud Function Firebase qui appelle l'API Claude. La clé API reste côté serveur, jamais dans l'application.
- **PDF** (facture, rapport) : génération avec expo-print ou côté Cloud Function.
- **Tests** : Jest (`jest-expo`), `npm test`. Les règles métier pures vivent dans `src/domain/` et sont testées sans Firebase.

## Avancement (plan de docs/SPEC.md § 6)

- [x] **Phase 1 – Socle** (30/11/2026) : Expo + Firebase, auth email (inscription, connexion, mot de passe oublié), thème clair/sombre, 5 onglets + « + », règles Firestore déployées. Connexion Google/Apple reportée (nécessite un dev build).
- [x] **Phase 2 – Profil** (30/11/2026) : écran Profil complet (infos, réseaux, tarifs, facturation), enregistré dans `users/{uid}`.
- [x] **Phase 3 – Collaborations** (01/12/2026) : formulaire (`nouvelle.tsx`), liste + filtres et fiche (`(tabs)/collaborations/index.tsx` et `[id].tsx`, pile dans l'onglet). Onglets Résumé, Stratégie et liste du Planning faits ; Paiements, Rapport, Facture et le bloc temps de story affichent « Arrive en phase N ». Règles dans `src/domain/collaboration.ts` (`generatePlan` vérifié identique à la maquette), `collaboration-form.ts`, `dates.ts`. Données : `CollaborationsProvider` (`src/data/collaborations.tsx`) écoute collaborations + sous-collections ; création atomique par batch.
- [x] **Phase 4 – Agenda et rappels** (01/12/2026) : écran Aujourd'hui complet (anneaux, à publier, rappels du jour et des 7 jours, Ton argent, temps de story par marque), Agenda (vue mois lundi en premier, puces ou points sur téléphone, détail du jour). Règles dans `src/domain/reminders.ts` et `notifications.ts`. Notifications locales (`expo-notifications`, `src/lib/notifications.ts`, no-op sur le web) : `NotificationsProvider` reprogramme les 14 prochains jours (max 60) à chaque changement et au retour au premier plan ; un bandeau sur Aujourd'hui demande l'autorisation. Non testées sur un vrai téléphone. Vue semaine et synchro Google/Apple Agenda restent « à prévoir » (spec § 2.2).
- [x] **Ajout hors spec – Événements libres et édition du planning** (01/12/2026, demandé par la cliente) : événements de l'agenda dans `users/{uid}/events/{id}` (tournage, rendez-vous, événement, colis, autre ; date, heure ou journée entière, note, collaboration liée facultative, rappel aucun/à l'heure/1 h avant/la veille) ; modales `evenement.tsx` et `publication.tsx` (ajouter, déplacer, modifier, supprimer une publication) ; `nouvelle.tsx?id=…` modifie la fiche (décalage proposé des publications à faire si le début change, la fin suit) et supprime la collaboration. Règles dans `src/domain/events.ts`, `publication-form.ts`, `time.ts` ; ouverture des modales via `src/lib/nav.ts`. Les compteurs de contenus sont recalculés à chaque ajout ou suppression.
- [x] **Phase 5 – Paiements et Finances** (02/12/2026) : onglet Paiements de la fiche (suivi, barre reçu/budget, message de relance à copier si en retard ou attendu sous 7 jours, historique, ajout et suppression d'un paiement) et écran Finances (4 totaux, par collaboration triée en retard → à recevoir → payées, 8 derniers paiements). Règles dans `src/domain/payments.ts` ; écritures `addPayment`/`deletePayment`. Les rappels de paiement passent par les notifications locales de la phase 4 ; FCM (serveur) reporté. « Voir la facture » ouvre l'onglet Facture (phase 7).
- [x] **Phase 6 – Temps de story** (02/12/2026) : en tête de l'onglet Planning, bloc « Temps de story » (minutes/secondes engagées modifiables, engagé/publié/reste, barre par story avec le manque en pointillé, message et bouton « Répartir le temps restant » ou « Ajouter une story de X s ») et « Détail de chaque story » (durée prévue et réelle modifiables, séquences de 15 s, statut, totaux). Règles dans `src/domain/stories.ts`, composants dans `src/ui/StoryPanels.tsx`. Les champs s'enregistrent à la sortie du champ. Écart à la spec voulu par la cliente : si tout le temps engagé est déjà publié et qu'il reste des stories à faire, pas de bouton « Répartir », seulement un message « bonus pour la marque ».
- [x] **Phase 7 – Rapport et facture** (02/12/2026) : onglet Rapport (4 chiffres, résumé à copier, statistiques par publication et utilisations du code saisies à la sortie du champ, « Marquer comme envoyé » annulable, coche aussi `checks.report`) et onglet Facture (numéro `FAC-AAAA-NNN` attribué à la première ouverture par transaction sur `users/{uid}.invoiceCounter`, remis à 1 chaque année ; TVA 20 %, copie texte, « Marquer comme envoyée » annulable, alerte si le profil n'a pas raison sociale/adresse/ICE/RIB). Export PDF des deux : `src/lib/pdf.ts` (expo-print + expo-sharing) et `pdf.web.ts` (impression navigateur). Règles dans `src/domain/report.ts`, `invoice.ts`, HTML dans `documents.ts`. Le numéro de facture exige une connexion. Envoi par email depuis l'app non fait (feuille de partage à la place).
- [x] **Préparation des stores** (07/12/2026, hors spec) : icône, splash (clair/sombre), favicon et icônes Android générés depuis le logo de la maquette par `scripts/make-icons.js` ; `app.json` avec identifiant `com.collabplan.app` (iOS et Android, à confirmer avant la 1re publication : non modifiable ensuite) ; `eas.json` (profils development/preview/production, pas encore lié à un compte Expo ; les variables `EXPO_PUBLIC_FIREBASE_*` devront être déclarées dans EAS). Suppression du compte dans Profil (mot de passe redemandé, efface toutes les données Firestore puis le compte : `src/data/account.ts`). Politique de confidentialité `src/app/confidentialite.tsx`, accessible connecté ou non (éditeur et contact à faire valider par la cliente ; URL publique nécessaire pour les stores). Pastille « Hors ligne » (`src/data/sync.ts`, `src/ui/OfflineBanner.tsx`) et `ErrorBoundary` dans `(app)/_layout.tsx`.
- [ ] **Phase 8 – Stratégie IA** : reportée par la cliente (07/12/2026) (Cloud Function + API Claude ; nécessite le forfait Blaze, à valider avec la cliente).
- [ ] Phase 9 : voir la spec.

Reste ouvert : Storage non activé sur le projet Firebase (nécessaire en phase 9 seulement). Code sur GitHub : https://github.com/imane1banzi/collabplan (privé, branche `main`).

## Environnement

- Node est installé en portable dans `%LOCALAPPDATA%\Programs\nodejs` (pas de droits admin). Si `npx` est introuvable dans un terminal ouvert avant l'installation : `$env:Path="$env:LOCALAPPDATA\Programs\nodejs;$env:Path"` (PowerShell) ou `PATH="/c/Users/044883/AppData/Local/Programs/nodejs:$PATH"` (bash).
- Lancer l'app : `npx expo start` (ajouter `--web` pour le navigateur). Ne pas mettre `CI=1`, sinon le rechargement automatique est coupé.
- Projet Firebase : `collabplan-5c5f2`. Config dans `.env.local` (non versionné). Déployer les règles : `npx firebase-tools deploy --only firestore:rules`.

## Organisation du code

- `src/app/(auth)/` : connexion, inscription, mot de passe oublié. `src/app/(app)/(tabs)/` : les 5 onglets ; `src/app/(app)/nouvelle.tsx` : formulaire en modale. L'accès est filtré par `Stack.Protected` dans `src/app/_layout.tsx`.
- `src/theme/` : tokens de la maquette (`tokens.ts`) et thème clair/sombre/automatique (`useAppTheme`). Ne jamais coder une couleur en dur.
- `src/ui/` : composants partagés (`Text`, `Button`, `TextField`, `Screen`/`Panel`, `PageHead`, `TabBar`, `icons`).
- `src/auth/AuthProvider.tsx` : session Firebase ; crée `users/{uid}` à la première connexion.
- `src/domain/` : types et règles métier pures. `src/data/` : accès Firestore.
- Expo Router 58 : `unstable_settings.anchor` (pas `initialRouteName`), onglets JS via `expo-router/js-tabs` (`tabBarPosition` est une option d'écran, la barre reçoit `navigateToTab(routeKey)`).

## Conventions

- Interface entièrement en **français**, en **tutoiement**, phrases courtes et verbes d'action (« Ajouter le paiement », « Marquer comme envoyée »).
- Monnaie : **dirham marocain**, affiché `8 000 DH` (format fr-FR, sans décimales). Stocker les montants en nombres (centimes ou décimal), jamais en texte.
- Dates affichées en français (`lun. 30 nov.`, `30/11/2026` sur la facture). Heures au format `19 h 00`.
- Durées de story stockées en **secondes**, affichées `1 min 30 s`.
- Plateformes : Instagram, TikTok, Facebook, YouTube.
- Types de contenu : story, reel, post, TikTok.
- Ne jamais coder en dur de vraies données personnelles. Les données de la maquette sont fictives.

## Façon de travailler

- Avance phase par phase (voir `docs/SPEC.md`, section « Plan de développement »). À la fin de chaque phase : l'app démarre, les tests passent, tu résumes ce qui a été fait et ce qui reste.
- Écris des tests unitaires pour chaque règle métier (statut de paiement, génération du planning, rappels, temps de story, totaux de facture et de rapport).
- Demande avant d'ajouter un service payant ou une dépendance lourde.
