import { useLocale, useTranslate } from '@trading/core/react';
import { LOCALES, createTranslator, otherLocale } from '@trading/translations';
import type { ComponentRef } from 'react';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeveloperNote } from '@/components/DeveloperNote';
import { DeveloperSettings } from '@/components/DeveloperSettings';
import { SettingsRow } from '@/components/SettingsRow';
import { SettingsSection } from '@/components/SettingsSection';
import { StackHeader } from '@/components/StackHeader';
import { StaleStrip } from '@/components/StaleStrip';
import { Note } from '@/components/States';
import { setAppearance, useAppearance } from '@/lib/appearance';
import { useSetLocale } from '@/lib/locale';
import { setNewInvestor, useNewInvestor } from '@/lib/newInvestor';
import { APPEARANCES } from '@/lib/preferences';

export default function SettingsScreen() {
    const t = useTranslate();
    const locale = useLocale();
    const setLocale = useSetLocale();
    const appearance = useAppearance();
    const newInvestor = useNewInvestor();
    const insets = useSafeAreaInsets();
    const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
    const breakItTop = useRef(0);

    return (
        <View style={styles.screen}>
            <StackHeader title={t('settings.title')} />
            <StaleStrip />
            <ScrollView
                ref={scroll}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
            >
                <DeveloperNote
                    {...(__DEV__
                        ? {
                              onShowBreakIt: () =>
                                  scroll.current?.scrollTo({ y: breakItTop.current })
                          }
                        : {})}
                />
                <SettingsSection label={t('settings.language')}>
                    {LOCALES.map((option) => (
                        <SettingsRow
                            key={option}
                            label={createTranslator(otherLocale(option))('language.name')}
                            selected={option === locale}
                            onPress={() => setLocale(option)}
                        />
                    ))}
                </SettingsSection>
                <SettingsSection label={t('settings.appearance')}>
                    {APPEARANCES.map((option) => (
                        <SettingsRow
                            key={option}
                            label={t(`settings.${option}`)}
                            selected={option === appearance}
                            onPress={() => setAppearance(option)}
                        />
                    ))}
                </SettingsSection>
                <SettingsSection label={t('settings.preview')} hint={t('settings.newInvestorHint')}>
                    <SettingsRow
                        label={t('settings.newInvestor')}
                        toggled={newInvestor}
                        onToggle={setNewInvestor}
                    />
                </SettingsSection>
                {__DEV__ && (
                    <View
                        onLayout={(event) => {
                            breakItTop.current = event.nativeEvent.layout.y;
                        }}
                    >
                        <DeveloperSettings />
                    </View>
                )}
                <Note>{t('disclaimer.text')}</Note>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { padding: 16, gap: 24 }
});
