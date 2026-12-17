import { useLocale, useTranslate } from '@trading/core/react';
import { LOCALES, createTranslator, otherLocale } from '@trading/translations';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeveloperSettings } from '@/components/DeveloperSettings';
import { SettingsRow } from '@/components/SettingsRow';
import { SettingsSection } from '@/components/SettingsSection';
import { StackHeader } from '@/components/StackHeader';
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

    return (
        <View style={styles.screen}>
            <StackHeader title={t('settings.title')} />
            <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
            >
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
                {__DEV__ && <DeveloperSettings />}
                <Note>{t('disclaimer.text')}</Note>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: { padding: 16, gap: 24 }
});
