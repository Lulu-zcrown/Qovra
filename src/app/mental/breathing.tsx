import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/Button';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { pad } from '@/lib/dates';
import { colors } from '@/theme/tokens';

const PHASES = [
  { label: 'Breathe in', seconds: 4, scale: 1 },
  { label: 'Pause', seconds: 2, scale: 1 },
  { label: 'Breathe out', seconds: 6, scale: 0.55 },
] as const;
const TOTAL = 5 * 60;

export default function Breathing() {
  const [running, setRunning] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState<number>(PHASES[0].seconds);
  const scale = useSharedValue(0.55);
  const phaseRef = useRef(0);

  const leftRef = useRef<number>(PHASES[0].seconds);

  useEffect(() => {
    if (!running) return;
    const animate = () => {
      const p = PHASES[phaseRef.current];
      scale.value = withTiming(p.scale, { duration: leftRef.current * 1000, easing: Easing.inOut(Easing.quad) });
    };
    animate();
    const t = setInterval(() => {
      leftRef.current -= 1;
      if (leftRef.current <= 0) {
        phaseRef.current = (phaseRef.current + 1) % PHASES.length;
        leftRef.current = PHASES[phaseRef.current].seconds;
        animate();
      }
      setLeft(leftRef.current);
      setPhase(phaseRef.current);
      setElapsed((e) => e + 1);
    }, 1000);
    return () => {
      clearInterval(t);
      cancelAnimation(scale);
    };
  }, [running, scale]);

  useEffect(() => {
    if (elapsed >= TOTAL) router.replace('/mental/complete');
  }, [elapsed]);

  const circle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const remaining = TOTAL - elapsed;

  return (
    <Screen
      scroll={false}
      footer={
        <View style={{ gap: 12 }}>
          <Button title={running ? 'Pause session' : 'Restart breathing'} variant="outline" onPress={() => setRunning((r) => !r)} />
          <Button title="Finish and check in" onPress={() => router.replace('/mental/complete')} />
        </View>
      }>
      <Header />
      <Text variant="title" center>{running ? 'Take a gentle pause' : 'Take your time'}</Text>
      <Text variant="small" center style={{ marginTop: 6 }}>
        {running ? `${pad(Math.floor(remaining / 60))}:${pad(remaining % 60)} remaining` : 'Your breathing session is paused. Restart whenever you feel ready.'}
      </Text>
      <View style={styles.stage} accessibilityLiveRegion="polite" accessibilityLabel={`${PHASES[phase].label}, ${left} seconds`}>
        <View style={styles.halo} />
        <Animated.View style={[styles.circle, circle]} />
        <View style={styles.label}>
          <Text variant="title" color={colors.white}>{running ? PHASES[phase].label : 'Paused'}</Text>
          {running ? <Text variant="heading" color={colors.white}>{left}</Text> : null}
        </View>
      </View>
      <Text variant="small" center>Breathe normally whenever you need to. Stop if you feel uncomfortable.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: colors.primaryTint },
  circle: { width: 240, height: 240, borderRadius: 120, backgroundColor: colors.accent },
  label: { position: 'absolute', alignItems: 'center', gap: 4 },
});
