import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'index' };

/** Liste des collaborations, puis la fiche, dans le même onglet. */
export default function CollaborationsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
