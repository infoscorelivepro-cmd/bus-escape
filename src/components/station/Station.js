// Stazione con la fila di passeggeri sul marciapiede.
// Il primo della fila è a sinistra, accanto al cartello della fermata.
import React, { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import StationArt from './StationArt';
import Passenger from './Passenger';
import { C } from '../../theme';

const P = 22;
const GAP = 3;

function Station({ width, queue, total, label, remainingLabel }) {
  const shift = useRef(new Animated.Value(0)).current;
  const prev = useRef(queue.length);
  useEffect(() => {
    // Quando qualcuno sale, la fila scorre di un posto verso la fermata.
    if (queue.length < prev.current) {
      shift.setValue(P + GAP);
      Animated.spring(shift, { toValue: 0, friction: 7, tension: 160, useNativeDriver: true }).start();
    }
    prev.current = queue.length;
  }, [queue.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = Math.max(1, Math.floor((width - 46) / (P + GAP)));
  const shown = queue.slice(0, visible);
  return (
    <View style={[styles.root, { width }]}>
      <StationArt width={width} height={132} label={label} />
      <View style={styles.counter}>
        <Text style={styles.counterValue}>{queue.length}</Text>
        <Text style={styles.counterLabel}>{remainingLabel}</Text>
      </View>
      <View style={styles.stop}>
        <View style={styles.stopSign}><Text style={styles.stopText}>BUS</Text></View>
        <View style={styles.pole} />
      </View>
      <Animated.View style={[styles.queue, { transform: [{ translateX: shift }] }]}>
        {shown.map((c, i) => (
          <View key={`${queue.length - i}`} style={{ marginRight: GAP, opacity: i < visible - 1 ? 1 : 0.5 }}>
            <Passenger color={c} size={P} />
          </View>
        ))}
      </Animated.View>
      {total ? <View style={[styles.progress, { width: width - 24 }]}><View style={[styles.progressFill, { width: `${Math.round((1 - queue.length / total) * 100)}%` }]} /></View> : null}
    </View>
  );
}

export default memo(Station);

const styles = StyleSheet.create({
  root: { height: 140 },
  counter: { position: 'absolute', top: 30, left: 10, backgroundColor: '#2F80FF', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3, alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  counterValue: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  counterLabel: { color: '#FFFFFF', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  stop: { position: 'absolute', left: 8, bottom: 8, alignItems: 'center' },
  stopSign: { backgroundColor: C.gold, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1, borderWidth: 1.5, borderColor: '#B9801A' },
  stopText: { color: C.ink, fontSize: 9, fontWeight: '900' },
  pole: { width: 3, height: 16, backgroundColor: '#6B778F' },
  queue: { position: 'absolute', left: 38, bottom: 4, flexDirection: 'row' },
  progress: { position: 'absolute', left: 12, bottom: -6, height: 4, borderRadius: 2, backgroundColor: 'rgba(30,42,68,0.15)', overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: C.success },
});
