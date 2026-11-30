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
- **Modèle Firestore** : `users/{uid}` (profil, réseaux inclus dans `networks`), `users/{uid}/collaborations/{id}` avec sous-collections `publications` et `payments`. Montants en nombres, durées en secondes, dates `YYYY-MM-DD` en chaîne pour les dates sans heure.
- **Rappels** : notifications locales planifiées (expo-notifications) et Firebase Cloud Messaging pour les rappels de paiement.
- **Stratégie IA** : une Cloud Function Firebase qui appelle l'API Claude. La clé API reste côté serveur, jamais dans l'application.
- **PDF** (facture, rapport) : génération avec expo-print ou côté Cloud Function.
- **Tests** : Jest (`jest-expo`), `npm test`. Les règles métier pures vivent dans `src/domain/` et sont testées sans Firebase.

## Avancement (plan de docs/SPEC.md § 6)

- [x] **Phase 1 – Socle** (30/11/2026) : Expo + Firebase, auth email (inscription, connexion, mot de passe oublié), thème clair/sombre, 5 onglets + « + », règles Firestore déployées. Connexion Google/Apple reportée (nécessite un dev build).
- [x] **Phase 2 – Profil** (30/11/2026) : écran Profil complet (infos, réseaux, tarifs, facturation), enregistré dans `users/{uid}`.
- [ ] **Phase 3 – Collaborations** : prochaine étape. Formulaire « Nouvelle collaboration » (`src/app/(app)/nouvelle.tsx`, actuellement un écran d'attente), liste + filtres, fiche (Résumé, Stratégie), `generatePlan` porté depuis la maquette avec tests.
- [ ] Phases 4 à 9 : voir la spec.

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
