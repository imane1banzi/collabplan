import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions } from 'react-native';

import { WIDE_BREAKPOINT } from '@/theme/tokens';
import { BottomTabBar, SideBar, TABS } from '@/ui/TabBar';

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;

  return (
    <Tabs
      tabBar={(props) => (wide ? <SideBar {...props} /> : <BottomTabBar {...props} />)}
      screenOptions={{ headerShown: false, tabBarPosition: wide ? 'left' : 'bottom' }}>
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />
      ))}
    </Tabs>
  );
}
