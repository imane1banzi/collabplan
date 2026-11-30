import { ComingSoon, PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';

export default function Collaborations() {
  return (
    <Screen>
      <PageHead title="Collaborations" />
      <Panel>
        <ComingSoon phase={3}>Toutes tes collaborations, filtrées par statut, avec leur fiche détaillée.</ComingSoon>
      </Panel>
    </Screen>
  );
}
