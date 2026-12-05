// Negozio: Remove Ads, gemme (acquisti reali via RevenueCat), monete e potenziamenti.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GoldButton, Sheet, ui } from '../components/UI';
import { C } from '../theme';
import { t } from '../i18n';
import { PRICES } from '../state/storage';
import PurchaseService from '../../lib/PurchaseService';

const periodLabel = (p) => ({ WEEKLY: t('weekly'), MONTHLY: t('monthly'), LIFETIME: t('lifetime') }[p] || p);
const TEST_MODE = !PurchaseService.isAvailable();

export default function ShopModal({ visible, onClose, save, actions }) {
  const [loading, setLoading] = useState(false);
  const [removeAds, setRemoveAds] = useState([]);
  const [gems, setGems] = useState([]);

  useEffect(() => {
    if (!visible) return;
    if (TEST_MODE) {
      setRemoveAds(__DEV__ ? PRICES.testRemoveAds : []);
      setGems(__DEV__ ? PRICES.testGemPacks : []);
      return;
    }
    let alive = true;
    setLoading(true);
    Promise.all([PurchaseService.getRemoveAdsPackages(), PurchaseService.getGemPackages()])
      .then(([r, g]) => { if (alive) { setRemoveAds(r); setGems(g); } })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [visible]);

  return (
    <Sheet visible={visible} onClose={onClose} title={t('shop')}>
      <View style={styles.balance}>
        <Text style={styles.balanceText}>🪙 {save.coins}</Text>
        <Text style={[styles.balanceText, { color: C.gem }]}>💎 {save.gems}</Text>
      </View>
      <ScrollView style={{ flexGrow: 0 }} showsVerticalScrollIndicator={false}>
        {!save.noAds ? (
          <>
            <Text style={ui.sectionTitle}>{t('removeAds')}</Text>
            <Text style={ui.rowSub}>{t('removeAdsSub')}</Text>
            {removeAds.map((p) => (
              <View key={p.id} style={ui.row}>
                <Text style={ui.rowText}>🚫 {periodLabel(p.period)}</Text>
                <GoldButton small title={p.price} onPress={() => actions.buyRemoveAds(p)} />
              </View>
            ))}
          </>
        ) : null}

        <Text style={ui.sectionTitle}>{t('gemPacks')}</Text>
        {gems.map((p) => (
          <View key={p.id} style={ui.row}>
            <Text style={ui.rowText}>💎 {p.gems}</Text>
            <GoldButton small title={p.price} onPress={() => actions.buyGems(p)} />
          </View>
        ))}
        {loading ? <ActivityIndicator color={C.gold} style={{ marginVertical: 12 }} /> : null}
        {!loading && !gems.length && !removeAds.length ? <Text style={ui.note}>{t('storeUnavailable')}</Text> : null}

        <Text style={ui.sectionTitle}>{t('coinPacks')}</Text>
        {PRICES.coinPacks.map((p) => (
          <View key={p.id} style={ui.row}>
            <Text style={ui.rowText}>🪙 {p.coins}</Text>
            <GoldButton small variant="dark" title={`💎 ${p.gems}`} onPress={() => actions.buyCoins(p)} />
          </View>
        ))}

        <Text style={ui.sectionTitle}>{t('powerups')}</Text>
        {[
          ['hint', '💡', t('hint')],
          ['undo', '↩️', t('undo')],
          ['remove', '🧲', t('remove')],
        ].map(([key, icon, label]) => {
          const price = PRICES.powerups[key];
          return (
            <View key={key} style={ui.row}>
              <View>
                <Text style={ui.rowText}>{icon} {label} ×{price.qty}</Text>
                <Text style={ui.rowSub}>{save.powerups[key]} ✓</Text>
              </View>
              <GoldButton small variant="dark" title={price.coins ? `🪙 ${price.coins}` : `💎 ${price.gems}`} onPress={() => actions.buyPowerup(key)} />
            </View>
          );
        })}
        {TEST_MODE && __DEV__ ? <Text style={ui.note}>{t('testMode')}</Text> : null}
      </ScrollView>
      <GoldButton small variant="ghost" title={t('restore')} onPress={actions.restore} style={{ marginTop: 12 }} />
      <GoldButton small variant="ghost" title={t('close')} onPress={onClose} style={{ marginTop: 8 }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  balance: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginBottom: 4 },
  balanceText: { color: C.gold, fontSize: 18, fontWeight: '900' },
});
