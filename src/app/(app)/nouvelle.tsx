import { router } from 'expo-router';

import { Button } from '@/ui/Button';
import { ComingSoon, PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';

export default function NouvelleCollaboration() {
  return (
    <Screen maxWidth={720}>
      <PageHead
        title="Nouvelle collaboration"
        actions={<Button label="Fermer" variant="quiet" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      />
      <Panel>
        <ComingSoon phase={3}>
          Remplis la fiche. CollabPlan prépare la stratégie et place chaque publication dans ton agenda.
        </ComingSoon>
      </Panel>
    </Screen>
  );
}
