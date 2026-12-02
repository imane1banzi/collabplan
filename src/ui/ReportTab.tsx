import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { setCodeUses, setPublicationStat, setReportSent, type CollabBundle } from '@/data/collaborations';
import { useProfile } from '@/data/profile';
import { plural } from '@/domain/collaboration';
import { formatShort } from '@/domain/dates';
import { reportHtml } from '@/domain/documents';
import { formatDH, toISODate } from '@/domain/format';
import { formatK, formatNumber, formatPercent, reportData, reportText } from '@/domain/report';
import { TYPE_LABELS } from '@/domain/types';
import { exportPdf } from '@/lib/pdf';
import { useAppTheme } from '@/theme/ThemeProvider';

import { FormError } from './AuthHeader';
import { Button } from './Button';
import { NumberField } from './NumberField';
import { MoneyFigure } from './PayBar';
import { TypeBadge } from './Pill';
import { CopyButton } from './PublicationRow';
import { Panel } from './Screen';
import { Text } from './Text';

const STAT_FIELDS = [
  ['views', 'Vues'],
  ['interactions', 'Interactions'],
  ['clicks', 'Clics'],
] as const;

/** Onglet Rapport de la fiche (§ 2.3, onglet 5 ; règles § 4.7). */
export function ReportTab({ c, color }: { c: CollabBundle; color: string }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const { profile } = useProfile(user?.uid, user?.email ?? '');
  const r = reportData(c);
  const text = reportText(c, profile?.name ?? '');
  const sent = !!c.checks?.report;
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    setPdfError(null);
    setExporting(true);
    try {
      await exportPdf(reportHtml(c, profile?.name ?? ''), `Bilan ${c.brand}`);
    } catch {
      setPdfError("Le PDF n'a pas pu être créé. Sur le web, autorise les fenêtres pop-up pour ce site.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
          <MoneyFigure label="Vues totales" value={formatK(r.views)} />
          <MoneyFigure label="Taux d’engagement" value={formatPercent(r.engagement)} />
          <MoneyFigure label="Clics sur le lien" value={formatNumber(r.clicks)} />
          {c.promoCode ? (
            <MoneyFigure label={`Code ${c.promoCode} utilisé`} value={`${formatNumber(c.codeUses || 0)} fois`} />
          ) : (
            <MoneyFigure label="Coût pour 1 000 vues" value={formatDH(r.cpm)} />
          )}
        </View>
      </Panel>

      <Panel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Text variant="h2">Résumé à envoyer à la marque</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <CopyButton text={text} label="Copier le résumé" doneLabel="Résumé copié" />
            <Button variant="quiet" label="Télécharger en PDF" onPress={download} loading={exporting} style={{ minHeight: 36, paddingHorizontal: 12 }} />
            <Button
              variant={sent ? 'quiet' : 'primary'}
              label={sent ? 'Rapport envoyé ✓' : 'Marquer comme envoyé'}
              onPress={() => setReportSent(user!.uid, c.id, !sent)}
              style={{ minHeight: 36, paddingHorizontal: 12 }}
            />
          </View>
        </View>
        {sent ? (
          <Text variant="small" tone="muted">
            {c.reportSentAt ? `Envoyé le ${formatShort(toISODate(new Date(c.reportSentAt)))}. ` : ''}Touche « Rapport envoyé » pour annuler.
          </Text>
        ) : null}
        <FormError message={pdfError} />
        <View style={{ backgroundColor: colors.tint, borderRadius: 10, padding: 14 }}>
          <Text selectable>{text}</Text>
        </View>
      </Panel>

      <Panel>
        <View style={{ gap: 2 }}>
          <Text variant="h2">Statistiques par publication</Text>
          <Text variant="small" tone="muted">
            À remplir 3 jours après chaque publication
          </Text>
        </View>
        {r.done.length ? (
          <View>
            {r.done.map((p, i) => (
              <View
                key={p.id}
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                  gap: 12,
                  paddingVertical: 10,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: colors.line,
                }}>
                <View style={{ flexBasis: 160, flexGrow: 1, gap: 4, alignSelf: 'center' }}>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <TypeBadge label={TYPE_LABELS[p.type]} color={color} />
                    <Text>{formatShort(p.scheduledDate)}</Text>
                  </View>
                  <Text variant="small" tone="muted">
                    {p.phase}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {STAT_FIELDS.map(([field, label]) => (
                    <View key={field} style={{ gap: 2 }}>
                      <Text variant="small" tone="muted">
                        {label}
                      </Text>
                      <NumberField
                        showLabel={false}
                        label={`${label}, ${TYPE_LABELS[p.type]} du ${formatShort(p.scheduledDate)}`}
                        value={p[field]}
                        onSave={(v) => setPublicationStat(user!.uid, c.id, p.id, field, v)}
                        width={92}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text tone="muted">
            Aucune publication terminée pour l’instant. Coche une publication dans le planning pour saisir ses statistiques.
          </Text>
        )}
        {c.promoCode ? (
          <NumberField
            label={`Utilisations du code ${c.promoCode}`}
            value={c.codeUses}
            onSave={(v) => setCodeUses(user!.uid, c.id, v)}
            width={220}
          />
        ) : null}
        {r.done.length < c.publications.length ? (
          <Text variant="small" tone="muted">
            Encore {plural(c.publications.length - r.done.length, 'publication')} à faire : le rapport se complète au fur et à mesure.
          </Text>
        ) : null}
      </Panel>
      <Text variant="small" tone="muted">
        Bientôt, les chiffres pourront être importés directement depuis Instagram, TikTok et Facebook.
      </Text>
    </>
  );
}
