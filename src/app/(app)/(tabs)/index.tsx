import { router } from 'expo-router';

import { formatLongDate } from '@/domain/format';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { ComingSoon, PageHead } from '@/ui/PageHead';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

export default function Aujourdhui() {
  const { colors } = useAppTheme();
  const today = formatLongDate(new Date());

  return (
    <Screen>
      <PageHead
        kicker={today.charAt(0).toUpperCase() + today.slice(1)}
        title={"Rien à publier aujourd'hui"}
        actions={
          <Button
            label="Nouvelle collaboration"
            onPress={() => router.push('/nouvelle')}
            icon={<Icon name="plus" size={16} color={colors.accentInk} />}
          />
        }
      />
      <Panel>
        <Text variant="h2">{"À publier aujourd'hui"}</Text>
        <ComingSoon phase={4}>Tes publications du jour, avec la case « publié » et la légende à copier.</ComingSoon>
      </Panel>
      <Panel>
        <Text variant="h2">Ton argent</Text>
        <ComingSoon phase={5}>Reçu ce mois-ci, en attente et en retard.</ComingSoon>
      </Panel>
    </Screen>
  );
}
