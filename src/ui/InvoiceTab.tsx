import { router } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { ensureInvoiceNumber, setInvoiceSent, setVat, type CollabBundle } from '@/data/collaborations';
import { useProfile } from '@/data/profile';
import { formatNumeric, formatShort, todayISO } from '@/domain/dates';
import { invoiceHtml } from '@/domain/documents';
import { formatDH, toISODate } from '@/domain/format';
import { emitterName, invoiceCalc, invoiceDetail, invoiceText, missingBillingInfo } from '@/domain/invoice';
import { joinFr } from '@/domain/collaboration';
import { exportPdf } from '@/lib/pdf';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { FormError } from './AuthHeader';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { CopyButton } from './PublicationRow';
import { Panel } from './Screen';
import { Text } from './Text';

/** Onglet Facture de la fiche (§ 2.3, onglet 6 ; règles § 4.8). */
export function InvoiceTab({ c }: { c: CollabBundle }) {
  const { user } = useAuth();
  const { profile } = useProfile(user?.uid, user?.email ?? '');
  const [numberError, setNumberError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  // Comme la maquette : la facture reçoit son numéro à la première ouverture de l'onglet.
  const assign = useCallback(() => {
    ensureInvoiceNumber(user!.uid, c.id, todayISO()).then(
      () => setNumberError(null),
      () => setNumberError('Impossible de créer le numéro de facture. Vérifie ta connexion internet, puis réessaie.'),
    );
  }, [user, c.id]);
  useEffect(() => {
    if (!c.invoiceNo) assign();
  }, [c.invoiceNo, assign, retry]);

  if (!c.invoiceNo || !profile) {
    return (
      <Panel>
        {numberError ? (
          <>
            <FormError message={numberError} />
            <Button label="Réessayer" variant="quiet" onPress={() => setRetry((n) => n + 1)} style={{ alignSelf: 'flex-start' }} />
          </>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <ActivityIndicator />
            <Text tone="muted">Création de la facture…</Text>
          </View>
        )}
      </Panel>
    );
  }

  return <Invoice c={c} profile={profile} />;
}

function Invoice({ c, profile }: { c: CollabBundle; profile: NonNullable<ReturnType<typeof useProfile>['profile']> }) {
  const { user } = useAuth();
  const { colors } = useAppTheme();
  const v = invoiceCalc(c, c.payments);
  const missing = missingBillingInfo(profile);
  const sent = c.invoiceSentAt != null;
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    setPdfError(null);
    setExporting(true);
    try {
      await exportPdf(invoiceHtml(c, profile), `Facture ${c.invoiceNo}`);
    } catch {
      setPdfError("Le PDF n'a pas pu être créé. Sur le web, autorise les fenêtres pop-up pour ce site.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      {missing.length ? (
        <Panel>
          <Text variant="h3">Complète ton profil</Text>
          <Text tone="muted">
            Il manque {joinFr(missing)} pour que ta facture soit complète. Ces informations viennent de ton profil.
          </Text>
          <Button variant="quiet" label="Ouvrir le profil" onPress={() => router.navigate('/profil')} style={{ alignSelf: 'flex-start', minHeight: 38 }} />
        </Panel>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <CopyButton text={invoiceText(c, profile)} label="Copier la facture" doneLabel="Facture copiée" />
        <Button variant="quiet" label="Télécharger en PDF" onPress={download} loading={exporting} style={{ minHeight: 36, paddingHorizontal: 12 }} />
        <Checkbox label="Appliquer la TVA (20 %)" value={c.vat} onChange={(x) => setVat(user!.uid, c.id, x)} />
        <Button
          variant={sent ? 'quiet' : 'primary'}
          label={sent ? `Envoyée le ${formatShort(toISODate(new Date(c.invoiceSentAt!)))} ✓` : 'Marquer comme envoyée'}
          onPress={() => setInvoiceSent(user!.uid, c.id, !sent)}
          style={{ minHeight: 36, paddingHorizontal: 12 }}
        />
      </View>
      {sent ? (
        <Text variant="small" tone="muted" style={{ marginTop: -12 }}>
          Touche « Envoyée le… » pour annuler.
        </Text>
      ) : null}
      <FormError message={pdfError} />

      <Panel>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 14,
            borderBottomWidth: 2,
            borderBottomColor: colors.ink,
          }}>
          <View>
            <Text variant="h1">Facture</Text>
            <Text tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
              N° {c.invoiceNo}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text>Date : {c.invoiceDate ? formatNumeric(c.invoiceDate) : ''}</Text>
            {c.dueDate ? <Text>Échéance : {formatNumeric(c.dueDate)}</Text> : null}
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          <Party title="Émetteur">
            <Text style={{ fontFamily: fonts.bodyBold }}>{emitterName(profile) || 'Nom à compléter'}</Text>
            {[profile.address, profile.ice ? `ICE : ${profile.ice}` : '', profile.email, profile.phone]
              .filter((x) => x.trim())
              .map((x) => (
                <Text key={x}>{x}</Text>
              ))}
          </Party>
          <Party title="Client">
            <Text style={{ fontFamily: fonts.bodyBold }}>{c.brand}</Text>
            <Text>{c.contact || 'Contact non renseigné'}</Text>
          </Party>
        </View>

        <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 12, gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.bodyBold }}>Campagne d’influence {c.brand}</Text>
              <Text variant="small" tone="muted">
                {invoiceDetail(c)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant="small" tone="muted">
                Qté 1 × {formatDH(v.ht)} HT
              </Text>
              <Text style={{ fontFamily: fonts.bodySemiBold, fontVariant: ['tabular-nums'] }}>{formatDH(v.ht)}</Text>
            </View>
          </View>
        </View>

        <View style={{ alignSelf: 'flex-end', width: '100%', maxWidth: 320, gap: 6 }}>
          <TotalRow label="Total HT" value={formatDH(v.ht)} />
          <TotalRow label={c.vat ? 'TVA 20 %' : 'TVA'} value={c.vat ? formatDH(v.tva) : 'Non applicable'} />
          {c.vat ? <TotalRow label="Total TTC" value={formatDH(v.ttc)} /> : null}
          <TotalRow label="Déjà réglé" value={formatDH(v.paid)} />
          <View style={{ borderTopWidth: 2, borderTopColor: colors.ink, paddingTop: 6 }}>
            <TotalRow label="Reste à payer" value={formatDH(v.rest)} grand />
          </View>
        </View>

        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 2 }}>
          <Text variant="small" tone="muted">
            Paiement par virement bancaire. RIB : {profile.rib || 'à compléter dans ton profil'}
          </Text>
          {c.vat ? null : (
            <Text variant="small" tone="muted">
              TVA non applicable selon le statut de l’émetteur.
            </Text>
          )}
          <Text variant="small" tone="muted">
            Merci pour votre confiance.
          </Text>
        </View>
      </Panel>
      <Text variant="small" tone="muted">
        Les informations de l’émetteur viennent de ton profil. Le PDF s’envoie ensuite par mail ou WhatsApp depuis la feuille de partage.
      </Text>
    </>
  );
}

function Party({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ flexBasis: 220, flexGrow: 1, gap: 2 }}>
      <Text variant="small" tone="muted" style={{ fontFamily: fonts.bodySemiBold, textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function TotalRow({ label, value, grand }: { label: string; value: string; grand?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text tone={grand ? 'ink' : 'muted'} style={grand ? { fontFamily: fonts.bodyBold } : undefined}>
        {label}
      </Text>
      <Text style={{ fontVariant: ['tabular-nums'], fontFamily: grand ? fonts.bodyBold : fonts.body, fontSize: grand ? 17 : 15 }}>{value}</Text>
    </View>
  );
}
