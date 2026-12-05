// Componenti pronti per banner (Home + Game) e native (Home).
// Si nascondono da soli se l'utente ha comprato Remove Ads o non ha dato il consenso.
import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

let GMA = null;
try {
  GMA = require('react-native-google-mobile-ads');
} catch {
  GMA = null;
}
import AdMobService, { AdUnits } from './AdMobService';

function useShowAds() {
  const [show, setShow] = useState(AdMobService.shouldShowAds());
  useEffect(() => AdMobService.subscribe(() => setShow(AdMobService.shouldShowAds())), []);
  return show;
}

export function GameBanner({ style }) {
  const show = useShowAds();
  if (!show || !GMA) return null;
  const { BannerAd, BannerAdSize } = GMA;
  return (
    <View style={[styles.banner, style]}>
      <BannerAd unitId={AdUnits.banner} size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}

export function HomeNativeAd({ style }) {
  const show = useShowAds();
  const [ad, setAd] = useState(null);

  useEffect(() => {
    if (!show || !GMA) return undefined;
    let alive = true;
    let loaded = null;
    GMA.NativeAd.createForAdRequest(AdUnits.native)
      .then((a) => { if (alive) { loaded = a; setAd(a); } else a.destroy(); })
      .catch(() => {});
    return () => { alive = false; loaded?.destroy(); };
  }, [show]);

  if (!show || !ad || !GMA) return null;
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = GMA;
  return (
    <NativeAdView nativeAd={ad} style={[styles.native, style]}>
      <View style={styles.row}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.badge}>Sponsorizzato</Text>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text style={styles.headline} numberOfLines={1}>{ad.headline}</Text>
          </NativeAsset>
          {ad.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body} numberOfLines={2}>{ad.body}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>
      <NativeMediaView style={styles.media} resizeMode="cover" />
      {ad.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text style={styles.cta}>{ad.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

// Palette in linea con la Home (dark + oro).
const GOLD = '#F5C451';
const styles = StyleSheet.create({
  banner: { alignItems: 'center', width: '100%' },
  native: {
    backgroundColor: '#161A26',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(245,196,81,0.35)',
    padding: 12,
    marginHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 44, height: 44, borderRadius: 10 },
  badge: { color: GOLD, fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  headline: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  body: { color: '#AEB4C2', fontSize: 12, marginTop: 2 },
  media: { width: '100%', aspectRatio: 16 / 9, marginTop: 10, borderRadius: 10, overflow: 'hidden' },
  cta: {
    marginTop: 10,
    backgroundColor: GOLD,
    color: '#1A1300',
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
});
