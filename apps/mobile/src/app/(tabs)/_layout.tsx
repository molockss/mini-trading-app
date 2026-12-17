import { Tabs } from 'expo-router/js-tabs';
import { HomeIcon, MarketsIcon, StarIcon } from '@/components/icons';
import { useTheme } from '@/lib/theme';

export default function TabsLayout() {
    const palette = useTheme();
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: palette.primary,
                tabBarInactiveTintColor: palette.textWeak,
                tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
                sceneStyle: { backgroundColor: palette.background }
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color }) => <HomeIcon color={color} />
                }}
            />
            <Tabs.Screen
                name="markets"
                options={{
                    title: 'Markets',
                    tabBarIcon: ({ color }) => <MarketsIcon color={color} />
                }}
            />
            <Tabs.Screen
                name="watchlist"
                options={{
                    title: 'Watchlist',
                    tabBarIcon: ({ color, focused }) => <StarIcon color={color} filled={focused} />
                }}
            />
        </Tabs>
    );
}
