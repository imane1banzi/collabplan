import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useCollaborations } from '@/data/collaborations';
import { formatShort, todayISO } from '@/domain/dates';
import { formatDH } from '@/domain/format';
import { dueText, financeSummary, type FinanceRow } from '@/domain/payments';
import { openCollaboration } from '@/lib/nav';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { FormError } from '@/ui/AuthHeader';
import { Button } from '@/ui/Button';
import { Columns } from '@/ui/Columns';
import { PageHead } from '@/ui/PageHead';
import { MoneyFigure, PayBar } from '@/ui/PayBar';
import { PayPill } from '@/ui/Pill';
import { Panel, Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';

export default function Finances() {
  const { collabs, loading, error } = useCollaborations();
  const s = financeSummary(collabs, todayISO());

  return (
    <Screen>
      <PageHead kicker="Finances" title="Budgets et paiements" />
      <FormError message={error} />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} />
      ) : collabs.length === 0 ? (
        <Panel>
          <Text variant="h2">Aucune collaboration</Text>
          <Text tone="muted">Ajoute ta première collaboration : son budget et ses paiements apparaîtront ici.</Text>
          <Button label="Nouvelle collaboration" onPress={() => router.push('/nouvelle')} style={{ alignSelf: 'flex-start' }} />
        </Panel>
      ) : (
        <>
          <Panel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
              <MoneyFigure label="Total des contrats" value={formatDH(s.total)} />
              <MoneyFigure label="Déjà reçu" value={formatDH(s.paid)} tone="ok" />
              <MoneyFigure label="En attente" value={formatDH(s.pending)} />
              <MoneyFigure label="En retard" value={formatDH(s.late)} tone={s.late ? 'bad' : undefined} />
            </View>
          </Panel>
          <Columns
            left={
              <Panel>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <Text variant="h2">Par collaboration</Text>
                  <Text variant="small" tone="muted">
                    Vert : reçu
                  </Text>
                </View>
                <View>
                  {s.rows.map((r, i) => (
                    <Row key={r.collab.id} r={r} first={i === 0} />
                  ))}
                </View>
              </Panel>
            }
            right={<RecentPayments recent={s.recent} />}
          />
        </>
      )}
    </Screen>
  );
}

function Row({ r, first }: { r: FinanceRow; first: boolean }) {
  const { colors } = useAppTheme();
  const c = r.collab;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.line,
      }}>
      <View style={{ flexBasis: 150, flexGrow: 1, gap: 2 }}>
        <Button variant="link" label={c.brand} onPress={() => openCollaboration(c.id, 'paiements')} />
        <Text variant="small" tone="muted">
          {dueText(c.dueDate, r.rest)}
        </Text>
        <Button variant="link" label="Voir la facture" onPress={() => openCollaboration(c.id, 'facture')} style={{ marginTop: 2 }} />
      </View>
      <View style={{ flexBasis: 180, flexGrow: 2, gap: 6 }}>
        <PayBar percent={r.percent} />
        <Text variant="small" tone="muted">
          {formatDH(r.paid)} reçus sur {formatDH(c.budget)}
        </Text>
      </View>
      <PayPill status={r.status} />
    </View>
  );
}

function RecentPayments({ recent }: { recent: ReturnType<typeof financeSummary>['recent'] }) {
  const { colors } = useAppTheme();
  return (
    <Panel>
      <Text variant="h2">Derniers paiements reçus</Text>
      {recent.length ? (
        <View>
          {recent.map(({ collab: c, payment: x }, i) => (
            <View
              key={x.id}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 10,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.line,
              }}>
              <View style={{ flexShrink: 1 }}>
                <Text style={{ fontFamily: fonts.bodySemiBold }}>{c.brand}</Text>
                <Text variant="small" tone="muted">
                  {formatShort(x.paidOn)}
                  {x.note ? `, ${x.note}` : ''}
                </Text>
              </View>
              <Text variant="label" style={{ fontVariant: ['tabular-nums'] }}>
                {formatDH(x.amount)}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text tone="muted">Aucun paiement enregistré.</Text>
      )}
    </Panel>
  );
}
