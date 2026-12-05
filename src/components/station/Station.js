// Stazione (render 3D) con la fila di passeggeri sul marciapiede.
// Il primo della fila è a sinistra, accanto al cartello della fermata.
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { PEOPLE, PERSON_SPRITE, STATION, STATION_SPRITE } from '../../sprites';
import { C } from '../../theme';

const PW = 19;
const PH = (PW * PERSON_SPRITE.h) / PERSON_SPRITE.w;
const GAP = 1;
const HEIGHT = 150;

function Station({ width, queue, lang = 'it', remainingLabel }) {
  const shift = useRef(new Animated.Value(0)).current;
  const prev = useRef(queue.length);
  useEffect(() => {
    // Quando qualcuno sale, la fila scorre di un posto verso la fermata.
    if (queue.length < prev.current) {
      shift.setValue(PW + GAP);
      Animated.spring(shift, { toValue: 0, friction: 7, tension: 160, useNativeDriver: true }).start();
    }
    prev.current = queue.length;
  }, [queue.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = Math.max(1, Math.floor((width - 44) / (PW + GAP)));
  const shown = queue.slice(0, visible);
  const imgH = HEIGHT - 14;
  const imgW = (imgH * STATION_SPRITE.w) / STATION_SPRITE.h;
  return (
    <View style={[styles.root, { width }]}>
      <View style={styles.sidewalk} />
      <Image source={STATION[lang] || STATION.it} style={{ position: 'absolute', top: -4, left: (width - imgW) / 2, width: imgW, height: imgH }} />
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
          <Image
            key={`${queue.length - i}`}
            source={PEOPLE[c] || PEOPLE.blue}
            style={{ width: PW, height: PH, marginRight: GAP, opacity: i < visible - 1 ? 1 : 0.45 }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

export default memo(Station);

const styles = StyleSheet.create({
  root: { height: HEIGHT },
  sidewalk: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, backgroundColor: '#E9EEF5', borderTopWidth: 3, borderTopColor: '#FFFFFF' },
  counter: { position: 'absolute', top: 8, left: 10, backgroundColor: '#2F80FF', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3, alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF', borderBottomWidth: 4, borderBottomColor: '#1B54C0' },
  counterValue: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  counterLabel: { color: '#FFFFFF', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  stop: { position: 'absolute', left: 8, bottom: 6, alignItems: 'center' },
  stopSign: { backgroundColor: C.gold, borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1, borderWidth: 1.5, borderColor: '#B9801A' },
  stopText: { color: C.ink, fontSize: 9, fontWeight: '900' },
  pole: { width: 3, height: 18, backgroundColor: '#6B778F' },
  queue: { position: 'absolute', left: 38, bottom: 4, flexDirection: 'row', alignItems: 'flex-end' },
});
