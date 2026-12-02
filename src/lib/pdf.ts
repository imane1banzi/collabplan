/**
 * Export PDF sur téléphone : expo-print crée le fichier, puis la feuille de partage
 * permet de l'enregistrer ou de l'envoyer (mail, WhatsApp…).
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export async function exportPdf(html: string, title: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title });
  } else {
    await Print.printAsync({ uri });
  }
}
