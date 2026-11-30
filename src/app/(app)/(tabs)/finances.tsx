import { ComingSoon, PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';

export default function Finances() {
  return (
    <Screen>
      <PageHead title="Finances" />
      <Panel>
        <ComingSoon phase={5}>Total des contrats, déjà reçu, en attente et en retard, collaboration par collaboration.</ComingSoon>
      </Panel>
    </Screen>
  );
}
