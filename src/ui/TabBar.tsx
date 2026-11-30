import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { Button } from './Button';
import { Icon, Logo, type IconName } from './icons';
import { Text } from './Text';

/** Libellés et icônes par route d'onglet (ordre de la maquette). */
export const TABS: { name: string; icon: IconName; label: string; short: string }[] = [
  { name: 'index', icon: 'aujourdhui', label: "Aujourd'hui", short: "Aujourd'hui" },
  { name: 'agenda', icon: 'agenda', label: 'Agenda', short: 'Agenda' },
  { name: 'collaborations', icon: 'collaborations', label: 'Collaborations', short: 'Collabs' },
  { name: 'finances', icon: 'finances', label: 'Finances', short: 'Finances' },
  { name: 'profil', icon: 'profil', label: 'Profil', short: 'Profil' },
];

const openNew = () => router.push('/nouvelle');

/** Téléphone : barre d'onglets en bas avec le « + » au centre. */
export function BottomTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;

  const items = TABS.map((t) => {
    const active = current === t.name;
    return (
      <Pressable
        key={t.name}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={t.label}
        onPress={() => goTo(state.routes, t.name, navigateToTab)}
        style={styles.tab}>
        <Icon name={t.icon} color={active ? colors.ink : colors.muted} />
        <Text
          numberOfLines={1}
          style={{ fontSize: 11, fontFamily: fonts.bodySemiBold, color: active ? colors.ink : colors.muted }}>
          {t.short}
        </Text>
      </Pressable>
    );
  });

  items.splice(
    2,
    0,
    <Pressable
      key="plus"
      accessibilityRole="button"
      accessibilityLabel="Nouvelle collaboration"
      onPress={openNew}
      style={({ pressed }) => [styles.plus, { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 }]}>
      <Icon name="plus" color={colors.accentInk} size={24} />
    </Pressable>,
  );

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: 6 + insets.bottom },
      ]}>
      {items}
    </View>
  );
}

/** Grand écran : barre latérale (logo, navigation, bouton Nouvelle collaboration). */
export function SideBar({ state, navigateToTab }: BottomTabBarProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;

  return (
    <View
      style={[
        styles.side,
        { backgroundColor: colors.surface, borderRightColor: colors.line, paddingTop: 24 + insets.top },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 }}>
        <Logo accent={colors.accent} ink={colors.ink} />
        <Text style={{ fontFamily: fonts.displayHeavy, fontSize: 20, letterSpacing: -0.4 }}>CollabPlan</Text>
      </View>
      <View accessibilityRole="tablist" style={{ gap: 2 }}>
        {TABS.map((t) => {
          const active = current === t.name;
          return (
            <Pressable
              key={t.name}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => goTo(state.routes, t.name, navigateToTab)}
              style={({ hovered }: { hovered?: boolean }) => [
                styles.sideItem,
                (active || hovered) && { backgroundColor: colors.tint },
              ]}>
              <Icon name={t.icon} size={20} color={active ? colors.ink : colors.muted} />
              <Text
                style={{
                  fontFamily: active ? fonts.bodySemiBold : fonts.bodyMedium,
                  color: active ? colors.ink : colors.muted,
                }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Button
        label="Nouvelle collaboration"
        onPress={openNew}
        icon={<Icon name="plus" size={16} color={colors.accentInk} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingHorizontal: 8,
  },
  tab: { alignItems: 'center', gap: 2, paddingVertical: 6, paddingHorizontal: 2, minWidth: 56 },
  plus: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  side: { width: 232, borderRightWidth: 1, paddingHorizontal: 16, paddingBottom: 24, gap: 24 },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
});

function goTo(routes: BottomTabBarProps['state']['routes'], name: string, navigateToTab: (key: string) => void) {
  const route = routes.find((r) => r.name === name);
  if (route) navigateToTab(route.key);
}
