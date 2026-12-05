// Componenti UI condivisi: pulsanti oro, contatori, pannelli modali.
import React, { useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../theme';
import SoundService from '../../lib/SoundService';

const PALETTES = {
  gold: { colors: ['#FFE27A', '#FFC83D', '#F5AE1C'], border: '#C98A0E', fg: C.goldText },
  dark: { colors: ['#FFFFFF', '#EEF3FA'], border: '#B9C7DA', fg: C.ink, ring: '#FFFFFF' },
  green: { colors: ['#7BEA9C', '#34D167', '#20B553'], border: '#16893D', fg: '#FFFFFF' },
  ghost: { colors: ['transparent', 'transparent'], border: 'transparent', fg: C.sub, ring: 'rgba(30,42,68,0.18)' },
};

export function GoldButton({ title, subtitle, onPress, style, variant = 'gold', disabled, icon, small }) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, friction: 5, tension: 300, useNativeDriver: true }).start();
  const p = PALETTES[variant];
  const radius = small ? 14 : 20;
  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        disabled={disabled}
        onPressIn={() => to(0.95)}
        onPressOut={() => to(1)}
        onPress={() => { SoundService.play('button'); onPress?.(); }}
        style={{ opacity: disabled ? 0.45 : 1 }}
      >
        <View style={[styles.btnShell, { borderRadius: radius, backgroundColor: p.border, paddingBottom: variant === 'ghost' ? 0 : small ? 3 : 5 }]}>
          <LinearGradient
            colors={p.colors}
            style={[styles.btn, small && styles.btnSmall, { borderRadius: radius, borderColor: p.ring || 'rgba(255,255,255,0.35)' }]}
          >
            {variant === 'gold' || variant === 'green' ? <View style={[styles.shine, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]} /> : null}
            <View style={styles.btnRow}>
              {typeof icon === 'string' ? <Text style={[styles.btnIcon, small && { fontSize: 16 }]}>{icon}</Text> : icon || null}
              <Text style={[styles.btnText, small && styles.btnTextSmall, { color: p.fg }]}>{title}</Text>
            </View>
            {subtitle ? <Text style={[styles.btnSub, { color: p.fg }]}>{subtitle}</Text> : null}
          </LinearGradient>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function Counter({ icon, value, color = '#E09A10', onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.counter} hitSlop={6}>
      {typeof icon === 'string' ? <Text style={styles.counterIcon}>{icon}</Text> : icon}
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
  sectionTitle: { color: '#2F80FF', fontSize: 13, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 14, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  rowText: { color: C.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: C.sub, fontSize: 12, marginTop: 2 },
  note: { color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 8 },
});

const styles = StyleSheet.create({
  btnShell: { overflow: 'hidden' },
  btn: { borderWidth: 1.5, paddingVertical: 15, paddingHorizontal: 22, alignItems: 'center', overflow: 'hidden' },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 12 },
  shine: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.22)' },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnIcon: { fontSize: 20 },
  btnText: { fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  btnTextSmall: { fontSize: 14, letterSpacing: 0.3 },
  btnSub: { fontSize: 12, fontWeight: '700', opacity: 0.8, marginTop: 2 },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#B9C7DA',
    borderRadius: 20,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: C.line,
    gap: 5,
  },
  counterIcon: { fontSize: 15 },
  counterText: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  plus: { color: C.goldText, backgroundColor: C.gold, borderRadius: 8, width: 16, height: 16, textAlign: 'center', fontSize: 12, fontWeight: '900', lineHeight: 16, overflow: 'hidden' },
  overlay: { flex: 1, backgroundColor: 'rgba(20,30,55,0.55)', justifyContent: 'center', padding: 20 },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    borderBottomWidth: 6,
    borderBottomColor: '#B9C7DA',
    maxHeight: '88%',
  },
  sheetTitle: { color: C.ink, fontSize: 24, fontWeight: '900', textAlign: 'center', marginBottom: 6 },
});
