import { ComingSoon, PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';

export default function Agenda() {
  return (
    <Screen>
      <PageHead title="Agenda" />
      <Panel>
        <ComingSoon phase={4}>Vue mois avec tes publications et tes paiements attendus, jour par jour.</ComingSoon>
      </Panel>
    </Screen>
  );
}
