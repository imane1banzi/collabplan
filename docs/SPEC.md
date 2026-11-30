# CollabPlan : cahier des charges

## 1. Objectif

Aider un créateur de contenu à gérer ses collaborations avec des marques, de la signature au paiement :

1. saisir le détail d'une collaboration ;
2. obtenir une stratégie de publication ;
3. être rappelé au bon moment (préparer, faire valider, publier, noter les stats, relancer un paiement) ;
4. suivre le budget, les paiements et le temps de story engagé ;
5. produire le rapport de fin de campagne et la facture.

Utilisateur principal : un créateur indépendant (auto-entrepreneur au Maroc dans la maquette). Une version « agence » pour gérer plusieurs créateurs est prévue plus tard.

## 2. Écrans

La navigation a 5 entrées et un bouton « + » (Nouvelle collaboration). Sur téléphone, c'est une barre d'onglets en bas ; sur grand écran, une barre latérale.

### 2.1 Aujourd'hui
- Titre dynamique : « 1 publication à faire aujourd'hui », « Tout est publié pour aujourd'hui » ou « Rien à publier aujourd'hui ».
- **Anneaux de story** : un anneau par collaboration en cours ou à venir. L'anneau est découpé en autant de traits que de publications, et un trait se colore (couleur de la marque) quand la publication est faite. Un appui ouvre la collaboration.
- **À publier aujourd'hui** : liste avec case « publié », type, heure, durée pour une story, étape, idée de contenu, bouton « Copier la légende ».
- Rappels du jour (relance de paiement, envoi de rapport…).
- **Rappels des 7 prochains jours**, groupés par jour.
- **Ton argent** : reçu ce mois-ci, en attente, en retard, et la liste des paiements à recevoir avec leur statut.
- **Temps de story par marque** : temps publié sur temps engagé, et ce qui reste.

### 2.2 Agenda
- Vue mois (lundi en premier), navigation mois précédent / suivant, bouton « Aujourd'hui ».
- Chaque jour affiche les publications (couleur de la marque, barrées si faites) et les paiements attendus.
- Un appui sur un jour affiche son détail : publications et rappels.
- Sur téléphone, les jours affichent des points de couleur.
- À prévoir : vue semaine et synchronisation avec Google Agenda et Apple Calendar.

### 2.3 Collaborations
- Filtres : Toutes, En cours, À venir, Terminées.
- Carte par collaboration : barre de progression segmentée, anneau, nom, catégorie, plateformes, dates, publications faites, temps de story, budget, statut de paiement.
- **Fiche collaboration**, avec un en-tête (anneau, nom, plateformes, dates, statut de paiement, publications, temps de story) et 6 onglets :
  1. **Résumé** : contenus demandés, temps de story engagé, objectif, code promo, lien, hashtags, validation par la marque, contact, consignes, prochaine publication.
  2. **Stratégie** : angle de la campagne selon l'objectif, horaires conseillés, conseil Facebook si Facebook est choisi, déroulé par étapes (frise), liste « À vérifier », chiffres à suivre selon l'objectif.
  3. **Planning** : bloc « Temps de story » (voir § 4.6), tableau « Détail de chaque story », puis toutes les publications avec case à cocher et bouton « Copier la légende ».
  4. **Paiements** : budget, déjà payé, reste à payer, barre de progression, statut, historique des paiements, formulaire d'ajout (montant, date, note), message de relance prêt à copier si le paiement est en retard ou attendu dans les 7 jours.
  5. **Rapport** : vues totales, taux d'engagement, clics, utilisations du code (ou coût pour 1 000 vues), résumé texte à envoyer à la marque, tableau de saisie des statistiques par publication, bouton « Marquer comme envoyé ».
  6. **Facture** : facture numérotée générée à partir du profil et de la collaboration, option TVA 20 %, boutons « Copier la facture » et « Marquer comme envoyée ». Export PDF dans l'app finale.

### 2.4 Finances
- Total des contrats, déjà reçu, en attente, en retard.
- Par collaboration : barre reçu / budget, échéance, statut, lien « Voir la facture ».
- Derniers paiements reçus.

### 2.5 Profil
- Nom, pseudo, thématiques, ville, email pro, téléphone.
- Réseaux : abonnés et taux d'engagement pour Instagram, TikTok, Facebook et YouTube.
- Tarifs en DH par story, reel, post et TikTok. Ils servent au budget conseillé.
- Facturation : raison sociale, ICE, adresse, RIB, TVA par défaut.

### 2.6 Nouvelle collaboration (formulaire)
- **Marque** : nom, catégorie, contact.
- **Campagne** : objectif (Ventes, Notoriété, Lancement produit, Événement), plateformes (Instagram, TikTok, Facebook, YouTube), dates de début et de fin.
- **Contenus** : nombre de stories, reels, posts et TikToks, et temps de story engagé (minutes + secondes).
- **Brief** : code promo, lien, hashtags et mentions, validation requise par la marque, consignes.
- **Budget** : montant total (DH), déjà payé, date limite de paiement, et budget conseillé calculé avec les tarifs du profil (bouton « Utiliser ce montant »).
- Validations : marque obligatoire, fin après début, au moins un contenu, au moins une plateforme. Les messages d'erreur disent quoi corriger.
- À l'enregistrement, l'app génère le planning et ouvre l'onglet Stratégie.

## 3. Modèle de données (proposition Postgres / Supabase)

```
profiles          user_id (PK, = auth.users.id), name, handle, niche, city, email, phone,
                  legal_name, ice, address, rib, vat_default bool,
                  rate_story, rate_reel, rate_post, rate_tiktok (numeric, DH)

social_accounts   id, user_id, platform enum(instagram,tiktok,facebook,youtube),
                  followers int, engagement_rate numeric

collaborations    id, user_id, brand, category, color_index smallint,
                  platforms platform[], objective enum(ventes,notoriete,lancement,evenement),
                  start_date, end_date,
                  story_count, reel_count, post_count, tiktok_count,
                  story_commit_seconds int default 0,
                  promo_code, link, hashtags, needs_validation bool,
                  budget numeric, due_date, contact, notes,
                  checks jsonb,            -- {mention, code, link, valid, stats, invoice, report}
                  code_uses int,
                  invoice_no, invoice_date, invoice_sent_at, vat bool,
                  report_sent_at, created_at

publications      id, collaboration_id, type enum(story,reel,post,tiktok),
                  scheduled_date, scheduled_time, phase text, idea text,
                  done bool, published_at,
                  planned_seconds int, actual_seconds int null,   -- stories uniquement
                  views int, interactions int, clicks int

payments          id, collaboration_id, paid_on date, amount numeric, note

attachments       id, collaboration_id, kind enum(contrat,capture,brief), storage_path
```

Row Level Security : chaque utilisateur ne voit que ses lignes (via `user_id` ou la collaboration parente).

## 4. Règles métier

Toutes ces règles sont implémentées dans le JavaScript de la maquette. Reprends-les à l'identique et couvre-les par des tests.

### 4.1 Statut d'une collaboration
- `upcoming` si début > aujourd'hui ; `done` si fin < aujourd'hui ; sinon `active`.

### 4.2 Statut de paiement
- `payé = somme des paiements`, `reste = max(0, budget − payé)`.
- **Payé** si budget > 0 et reste = 0 ;
- sinon **En retard** si la date limite est passée ;
- sinon **Partiellement payé** si payé > 0 ;
- sinon **Non payé**.

### 4.3 Génération du planning (`generatePlan`)
Soit N le nombre de jours de la campagne ; une position p (0 → 1) donne la date `début + round(p × (N−1))`.
- **Vidéos** (reels, puis TikToks, puis posts), aux positions 0.2, 0.55, 0.8, 0.4, 0.95… La première est l'étape « Lancement » (« Révélation » si l'objectif est Lancement produit), les suivantes sont « Rappel ».
- **Stories**, dans cet ordre de priorité :
  1. Conversion (p = 0.25, 20 h 00, code promo + lien) ;
  2. Dernière chance (p = 1, 12 h 30) ;
  3. Teasing (p = 0, 19 h 00) ;
  4. Preuve (p = 0.6, 19 h 30) ;
  5. puis des stories « Coulisses » (18 h 00) aux positions 0.42, 0.75, 0.12…
- Horaires par défaut : story 19 h 00, reel 18 h 30, TikTok 20 h 30, post 12 h 00.
- Chaque publication reçoit une idée de contenu rédigée selon son type, son étape, la marque et le code promo.
- **Version IA (phase 7)** : l'Edge Function envoie la fiche et le profil à l'API Claude et reçoit un planning JSON au même format, avec des idées plus personnalisées. Les règles ci-dessus restent la solution de secours si l'IA échoue.

### 4.4 Liste « À vérifier »
- Mention « Collaboration commerciale » sur chaque contenu ;
- code lisible (s'il y a un code) ;
- sticker lien (s'il y a un lien) ;
- vidéos envoyées pour validation (si la validation est requise) ;
- captures des statistiques gardées ;
- facture envoyée ;
- rapport de fin de campagne envoyé.

### 4.5 Rappels
Pour chaque publication non faite :
- J-2 à 10 h : « Préparer » (sauf stories) ;
- J-1 à 11 h : « Envoyer à la marque pour validation » (sauf stories, si la validation est requise) ;
- le jour J à l'heure prévue : « Publier », avec la durée pour une story.

Pour chaque publication faite :
- J+3 à 10 h : « Noter les stats ».

Pour les paiements :
- à la date limite : « Paiement attendu » ;
- si le paiement est en retard : « Relancer » chaque jour.

Pour le rapport :
- si toutes les publications sont faites et que le rapport n'est pas envoyé : « Envoyer le rapport » à fin + 2 jours, ou le jour même si cette date est passée.

Ces rappels deviennent des notifications push dans l'app.

### 4.6 Temps de story
- `story_commit_seconds` = temps total de story prévu au contrat.
- Répartition (`splitTime`) entre les stories par pas de 5 s, le reste allant aux premières. Sans temps engagé, chaque story vaut 15 s par défaut.
- Durée effective d'une story = durée réelle si elle est publiée et renseignée, sinon durée prévue.
- **Publié** = somme des durées effectives des stories publiées.
- **Reste** = max(0, engagé − publié).
- **Écart** = engagé − (publié + durées prévues des stories à faire).
- Messages et actions :
  - écart = 0 : « correspond exactement » ;
  - écart non nul avec des stories à faire : afficher ce qui manque ou ce qui dépasse, avec le bouton **« Répartir le temps restant »**, qui redistribue (engagé − publié) entre les stories à faire ;
  - toutes les stories publiées et écart > 0 : bouton **« Ajouter une story de X s »** ;
  - toutes les stories publiées et écart < 0 : « Tu as publié X de plus ».
- Séquences = arrondi supérieur de (durée ÷ 15 s).

### 4.7 Rapport
- Vues, interactions et clics = sommes sur les publications faites.
- Taux d'engagement = interactions ÷ vues.
- Coût pour 1 000 vues = budget ÷ vues × 1 000.
- Meilleure publication = celle qui a le plus de vues.
- Le texte du résumé reprend ces chiffres, plus le temps de story et les utilisations du code.

### 4.8 Facture
- Numéro `FAC-AAAA-NNN`, séquentiel par utilisateur.
- Une ligne « Campagne d'influence {marque} » (contenus, temps de story, plateformes, dates), quantité 1, prix HT = budget.
- TVA 20 % si elle est cochée (par défaut, la valeur du profil), sinon la mention « TVA non applicable ».
- Total TTC, déjà réglé, reste à payer.
- Pied de facture : RIB.
- Export PDF et envoi par email dans l'app finale.

## 5. Design

Les tokens sont repris de la maquette (voir le bloc `:root` du CSS).

- Polices : **Bricolage Grotesque** pour les titres et les chiffres, **Instrument Sans** pour le texte.
- Couleurs claires : fond `#F5F4F9`, surface `#FFFFFF`, encre `#1C1930`, accent framboise `#C8195A`.
- Couleurs de statut : vert `#16794F`, ambre `#965800`, rouge `#B42B23`.
- Couleurs de marque (attribuées tour à tour) : `#C2457A`, `#8A5526`, `#2C63CF`, `#2A7F6C`, `#7A4FD0`, `#B86F05`.
- Mode sombre complet : valeurs dans la maquette.
- Élément signature : les **anneaux de story segmentés** et les **barres segmentées**, où chaque segment représente une publication, ou une durée pour le temps de story.

## 6. Plan de développement

1. **Socle** : projet Expo + TypeScript, Supabase, authentification (email + Google/Apple), schéma de base, RLS, thème clair/sombre, navigation.
2. **Profil** : écran Profil, tarifs, réseaux, facturation.
3. **Collaborations** : formulaire, liste, filtres, fiche (Résumé, Stratégie) et génération du planning par règles.
4. **Agenda et rappels** : vue mois et jour, écran Aujourd'hui, notifications locales planifiées.
5. **Paiements et Finances** : paiements, statuts, relances, écran Finances.
6. **Temps de story** : temps engagé, détail par story, répartition, ajout de story.
7. **Rapport et facture** : saisie des stats, résumé, facture, export PDF.
8. **Stratégie IA** : Edge Function avec l'API Claude, secours par les règles.
9. **Plus tard** : import automatique des statistiques (API Instagram, TikTok, Facebook), synchronisation des calendriers, mode agence, pièces jointes (contrats, captures), abonnement.
