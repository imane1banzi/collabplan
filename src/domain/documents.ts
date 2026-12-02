/**
 * Pages HTML imprimées en PDF (expo-print) : facture et rapport de fin de campagne.
 * Mise en page reprise des blocs `.invoice` et « Rapport » de la maquette, en thème clair.
 */
import { palettes } from '../theme/tokens';

import { storyStats } from './collaboration';
import { formatNumeric, formatShort } from './dates';
import { formatDH, formatDuration } from './format';
import { emitterName, invoiceCalc, invoiceDetail } from './invoice';
import { formatK, formatNumber, formatPercent, reportData, reportText } from './report';
import { TYPE_LABELS, type CollabWithItems, type Profile } from './types';

const C = palettes.light;

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}
const e = escapeHtml;
const br = (lines: string[]) => lines.filter((x) => x.trim()).map(e).join('<br>');

function page(title: string, body: string): string {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${e(title)}</title>
<style>
  @page { margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${C.ink}; font-size: 12.5px; line-height: 1.5; margin: 0; }
  h1 { font-size: 26px; margin: 0; letter-spacing: -0.02em; }
  h2 { font-size: 15px; margin: 0 0 8px; }
  h3 { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: ${C.muted}; margin: 0 0 6px; }
  .muted { color: ${C.muted}; }
  .num { font-variant-numeric: tabular-nums; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; padding-bottom: 18px; border-bottom: 2px solid ${C.ink}; }
  .parties { display: flex; gap: 24px; margin: 22px 0; }
  .parties > div { flex: 1; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 18px; }
  th { text-align: left; font-size: 11px; color: ${C.muted}; font-weight: 600; border-bottom: 1px solid ${C.lineStrong}; padding: 6px 8px; }
  td { border-bottom: 1px solid ${C.line}; padding: 8px; vertical-align: top; }
  .r { text-align: right; }
  .totals { margin-left: auto; width: 300px; display: grid; grid-template-columns: 1fr auto; gap: 6px 16px; }
  .totals dt { color: ${C.muted}; } .totals dd { margin: 0; text-align: right; }
  .totals .grand { font-weight: 700; font-size: 15px; color: ${C.ink}; border-top: 2px solid ${C.ink}; padding-top: 6px; }
  .foot { margin-top: 28px; padding-top: 12px; border-top: 1px solid ${C.line}; color: ${C.muted}; font-size: 11.5px; }
  .foot p { margin: 2px 0; }
  .stats { display: flex; gap: 10px; margin: 18px 0; }
  .stat { flex: 1; border: 1px solid ${C.line}; border-radius: 10px; padding: 10px 12px; }
  .stat dt { font-size: 11px; color: ${C.muted}; } .stat dd { margin: 2px 0 0; font-size: 19px; font-weight: 700; }
  pre { white-space: pre-wrap; font-family: inherit; background: ${C.paper}; border-radius: 10px; padding: 14px; margin: 0 0 18px; }
</style></head><body>${body}</body></html>`;
}

export function invoiceHtml(c: CollabWithItems, p: Profile): string {
  const v = invoiceCalc(c, c.payments);
  const body = `
  <div class="top">
    <div><h1>Facture</h1><p class="muted num">N° ${e(c.invoiceNo ?? '')}</p></div>
    <div class="num r"><p>Date : ${c.invoiceDate ? formatNumeric(c.invoiceDate) : ''}</p>${c.dueDate ? `<p>Échéance : ${formatNumeric(c.dueDate)}</p>` : ''}</div>
  </div>
  <div class="parties">
    <div><h3>Émetteur</h3><p><strong>${e(emitterName(p))}</strong><br>${br([p.address, p.ice ? `ICE : ${p.ice}` : '', p.email, p.phone])}</p></div>
    <div><h3>Client</h3><p><strong>${e(c.brand)}</strong><br>${e(c.contact || 'Contact non renseigné')}</p></div>
  </div>
  <table>
    <thead><tr><th>Désignation</th><th class="r">Qté</th><th class="r">Prix HT</th><th class="r">Total HT</th></tr></thead>
    <tbody><tr>
      <td><strong>Campagne d'influence ${e(c.brand)}</strong><br><span class="muted">${e(invoiceDetail(c))}</span></td>
      <td class="r num">1</td><td class="r num">${formatDH(v.ht)}</td><td class="r num">${formatDH(v.ht)}</td>
    </tr></tbody>
  </table>
  <dl class="totals num">
    <dt>Total HT</dt><dd>${formatDH(v.ht)}</dd>
    <dt>TVA${c.vat ? ' 20 %' : ''}</dt><dd>${c.vat ? formatDH(v.tva) : 'Non applicable'}</dd>
    ${c.vat ? `<dt>Total TTC</dt><dd>${formatDH(v.ttc)}</dd>` : ''}
    <dt>Déjà réglé</dt><dd>${formatDH(v.paid)}</dd>
    <dt class="grand">Reste à payer</dt><dd class="grand">${formatDH(v.rest)}</dd>
  </dl>
  <div class="foot">
    <p>Paiement par virement bancaire. RIB : <span class="num">${e(p.rib)}</span></p>
    ${c.vat ? '' : "<p>TVA non applicable selon le statut de l'émetteur.</p>"}
    <p>Merci pour votre confiance.</p>
  </div>`;
  return page(`Facture ${c.invoiceNo ?? ''}`, body);
}

export function reportHtml(c: CollabWithItems, signature: string): string {
  const r = reportData(c);
  const s = storyStats(c.storyCommitSeconds, c.publications);
  const rows = r.done
    .map(
      (x) =>
        `<tr><td>${TYPE_LABELS[x.type]} du ${formatShort(x.scheduledDate)}</td><td>${e(x.phase)}</td>` +
        `<td class="r num">${x.views == null ? '' : formatNumber(x.views)}</td>` +
        `<td class="r num">${x.interactions == null ? '' : formatNumber(x.interactions)}</td>` +
        `<td class="r num">${x.clicks == null ? '' : formatNumber(x.clicks)}</td></tr>`,
    )
    .join('');
  const body = `
  <div class="top"><div><h1>Bilan de la campagne ${e(c.brand)}</h1>
    <p class="muted">Du ${formatShort(c.startDate)} au ${formatShort(c.endDate)}</p></div></div>
  <dl class="stats">
    <div class="stat"><dt>Vues totales</dt><dd>${formatK(r.views)}</dd></div>
    <div class="stat"><dt>Taux d'engagement</dt><dd>${formatPercent(r.engagement)}</dd></div>
    <div class="stat"><dt>Clics sur le lien</dt><dd>${formatNumber(r.clicks)}</dd></div>
    <div class="stat"><dt>${c.promoCode ? `Code ${e(c.promoCode)} utilisé` : 'Coût pour 1 000 vues'}</dt>
      <dd>${c.promoCode ? `${formatNumber(c.codeUses || 0)} fois` : formatDH(r.cpm)}</dd></div>
    ${s.commit ? `<div class="stat"><dt>Temps de story</dt><dd>${formatDuration(s.published)}</dd></div>` : ''}
  </dl>
  <pre>${e(reportText(c, signature))}</pre>
  ${rows ? `<h2>Statistiques par publication</h2><table><thead><tr><th>Publication</th><th>Étape</th><th class="r">Vues</th><th class="r">Interactions</th><th class="r">Clics</th></tr></thead><tbody>${rows}</tbody></table>` : ''}`;
  return page(`Bilan ${c.brand}`, body);
}
