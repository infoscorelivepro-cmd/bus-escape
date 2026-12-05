// Componenti UI condivisi: pulsanti oro, contatori, pannelli modali.
import React, { useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import SoundService from '../../lib/SoundService';

export function GoldButton({ title, subtitle, onPress, style, variant = 'gold', disabled, icon, small }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, friction: 5, tension: 300, useNativeDriver: true }).start();
  const palette = {
    gold: { bg: C.gold, border: C.goldDeep, fg: C.goldText },
    dark: { bg: C.cardHi, border: 'rgba(245,196,81,0.4)', fg: C.text },
    green: { bg: C.success, border: '#1F9E68', fg: '#04150D' },
    ghost: { bg: 'transparent', border: 'rgba(255,255,255,0.15)', fg: C.sub },
  }[variant];
  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        disabled={disabled}
        onPressIn={() => to(0.94)}
        onPressOut={() => to(1)}
        onPress={() => { SoundService.play('button'); onPress?.(); }}
        style={[
          styles.btn,
          small && styles.btnSmall,
          { backgroundColor: palette.bg, borderColor: palette.border, opacity: disabled ? 0.45 : 1 },
        ]}
      >
        <View style={styles.btnRow}>
          {icon ? <Text style={[styles.btnIcon, small && { fontSize: 16 }]}>{icon}</Text> : null}
          <Text style={[styles.btnText, small && styles.btnTextSmall, { color: palette.fg }]}>{title}</Text>
        </View>
        {subtitle ? <Text style={[styles.btnSub, { color: palette.fg }]}>{subtitle}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

export function Counter({ icon, value, color = C.gold, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.counter} hitSlop={6}>
      <Text style={styles.counterIcon}>{icon}</Text>
      <Text style={[styles.counterText, { color }]}>{value}</Text>
      {onPress ? <Text style={styles.plus}>+</Text> : null}
    </Pressable>
  );
}

export function Sheet({ visible, onClose, title, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

export const ui = StyleSheet.create({
  sectionTitle: { color: C.gold, fontSize: 13, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 14, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  rowText: { color: C.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  note: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 8 },
});

const styles = StyleSheet.create({
  btn: { borderRadius: 18, borderWidth: 2, borderBottomWidth: 5, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center' },
  btnSmall: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, borderBottomWidth: 3 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnIcon: { fontSize: 20 },
  btnText: { fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  btnTextSmall: { fontSize: 14, letterSpacing: 0.3 },
  btnSub: { fontSize: 12, fontWeight: '700', opacity: 0.8, marginTop: 2 },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: C.line,
    gap: 5,
  },
  counterIcon: { fontSize: 15 },
  counterText: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  plus: { color: C.goldText, backgroundColor: C.gold, borderRadius: 8, width: 16, height: 16, textAlign: 'center', fontSize: 12, fontWeight: '900', lineHeight: 16, overflow: 'hidden' },
  overlay: { flex: 1, backgroundColor: 'rgba(3,5,10,0.72)', justifyContent: 'center', padding: 20 },
  sheet: {
    backgroundColor: C.card,
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(245,196,81,0.3)',
    maxHeight: '88%',
  },
  sheetTitle: { color: C.text, fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 6 },
});
