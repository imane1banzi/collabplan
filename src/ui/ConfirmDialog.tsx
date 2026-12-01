import { Modal, Pressable, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';

import { Button } from './Button';
import { Text } from './Text';

/**
 * Confirmation avant une action irréversible (suppression).
 * `Alert.alert` de React Native ne fonctionne pas sur le web, d'où cette modale.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  busy,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable
        onPress={onCancel}
        accessibilityLabel="Annuler"
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'rgba(0,0,0,0.4)' }}>
        <Pressable
          onPress={() => {}}
          accessibilityRole="alert"
          style={{ width: '100%', maxWidth: 400, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 20, gap: 12 }}>
          <Text variant="h2">{title}</Text>
          <Text tone="muted">{message}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
            <Button variant="quiet" label="Annuler" onPress={onCancel} />
            <Button label={confirmLabel} onPress={onConfirm} loading={busy} style={{ backgroundColor: colors.bad, borderColor: colors.bad }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
