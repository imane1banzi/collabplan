import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/ui/Button';
import { PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

/**
 * Politique de confidentialité, accessible connecté ou non (lien exigé par l'App Store et Google Play).
 * À faire relire par la cliente : identité de l'éditeur et adresse de contact.
 */
const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Ce que CollabPlan enregistre',
    body: [
      'Ton compte : ton nom, ton email et ton mot de passe (chiffré, jamais lisible par nous).',
      'Ton profil : pseudo, thématiques, ville, téléphone, abonnés et engagement par réseau, tarifs.',
      'Tes informations de facturation : raison sociale, adresse, ICE et RIB, pour les afficher sur tes factures.',
      'Tes collaborations : marques, contacts, budgets, publications, paiements, statistiques et événements de ton agenda.',
    ],
  },
  {
    title: 'Pourquoi',
    body: [
      'Uniquement pour faire fonctionner l’app : planifier tes publications, te rappeler les échéances, suivre tes paiements et préparer tes rapports et factures.',
      'Pas de publicité, pas de revente, pas de traceur publicitaire. Tes données ne sont pas utilisées pour te profiler.',
    ],
  },
  {
    title: 'Où sont tes données',
    body: [
      'Elles sont stockées chez Google Firebase (Authentication et Cloud Firestore), sur des serveurs Google Cloud. Seul ton compte peut les lire et les modifier.',
      'Les rappels sont des notifications programmées sur ton téléphone : elles ne passent par aucun serveur.',
      'Les PDF de rapport et de facture sont créés sur ton appareil. Ils ne sont envoyés à personne tant que tu ne les partages pas.',
    ],
  },
  {
    title: 'Combien de temps',
    body: ['Tant que ton compte existe. Quand tu le supprimes, toutes tes données sont effacées.'],
  },
  {
    title: 'Tes droits',
    body: [
      'Tu peux consulter et corriger tes informations à tout moment dans l’app.',
      'Tu peux supprimer ton compte et toutes tes données depuis Profil, « Supprimer mon compte ».',
      'Conformément à la loi 09-08 sur la protection des données personnelles, tu peux aussi exercer tes droits d’accès, de rectification et d’opposition en écrivant à l’adresse de contact indiquée sur la page de CollabPlan dans l’App Store ou Google Play.',
    ],
  },
];

export default function Confidentialite() {
  return (
    <Screen maxWidth={720}>
      <PageHead kicker="CollabPlan" title="Politique de confidentialité" />
      <Text tone="muted">Mise à jour le 7 décembre 2026.</Text>
      {SECTIONS.map((s) => (
        <Panel key={s.title}>
          <Text variant="h2">{s.title}</Text>
          <View style={{ gap: 8 }}>
            {s.body.map((p) => (
              <Text key={p}>{p}</Text>
            ))}
          </View>
        </Panel>
      ))}
      <Button
        label="Retour"
        variant="quiet"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </Screen>
  );
}
