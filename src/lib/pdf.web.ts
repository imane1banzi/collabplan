/**
 * Export PDF sur le web : ouvre la page dans une nouvelle fenêtre et lance l'impression
 * (« Enregistrer au format PDF » dans la boîte de dialogue du navigateur).
 */
export async function exportPdf(html: string, _title: string): Promise<void> {
  const w = window.open('', '_blank');
  if (!w) throw new Error('popup');
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 250);
}
