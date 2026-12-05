import React, { useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { GoldButton, Sheet, ui } from '../components/UI';
import { C } from '../theme';
import { t } from '../i18n';
import SoundService from '../../lib/SoundService';
import AdMobService from '../../lib/AdMobService';

export default function SettingsModal({ visible, onClose, onRestore }) {
  const [prefs, setPrefs] = useState(SoundService.getPrefs());
  useEffect(() => { if (visible) setPrefs(SoundService.getPrefs()); }, [visible]);
  const toggle = async (key) => setPrefs(await SoundService.setPrefs({ [key]: !prefs[key] }));

  return (
    <Sheet visible={visible} onClose={onClose} title={t('settings')}>
      {[
        ['sound', '🔊', t('sound')],
        ['haptics', '📳', t('haptics')],
      ].map(([key, icon, label]) => (
        <View key={key} style={ui.row}>
          <Text style={ui.rowText}>{icon} {label}</Text>
          <Switch value={prefs[key]} onValueChange={() => toggle(key)} trackColor={{ true: C.gold, false: '#333A4D' }} thumbColor="#fff" />
        </View>
      ))}
      <GoldButton small variant="dark" title={t('privacy')} onPress={() => AdMobService.showPrivacyOptions()} style={{ marginTop: 16 }} />
      <GoldButton small variant="dark" title={t('restore')} onPress={onRestore} style={{ marginTop: 10 }} />
      <GoldButton small variant="ghost" title={t('close')} onPress={onClose} style={{ marginTop: 10 }} />
      <Text style={ui.note}>{t('version')} {Constants.expoConfig?.version || '1.0.0'}</Text>
    </Sheet>
  );
}
