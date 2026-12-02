import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme/tokens';

const ROUTE = 'M40 300 L40 220 L150 220 L150 120 L260 120 L260 50 L330 50';
// Points along the route used to place the rider (0 → 1).
const POINTS: [number, number][] = [
  [40, 300], [40, 220], [150, 220], [150, 120], [260, 120], [260, 50], [330, 50],
];

function pointAt(t: number): [number, number] {
  const segs = POINTS.slice(1).map((p, i) => {
    const a = POINTS[i];
    return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
  });
  const total = segs.reduce((s, x) => s + x.len, 0);
  let d = Math.min(1, Math.max(0, t)) * total;
  for (const s of segs) {
    if (d <= s.len) {
      const k = d / s.len;
      return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k];
    }
    d -= s.len;
  }
  return POINTS[POINTS.length - 1];
}

/**
 * Illustrated delivery route. A live map with the rider's GPS needs a maps
 * provider and a rider app; this shows progress until those are connected.
 */
export function RouteMap({ progress }: { progress: number }) {
  const [x, y] = pointAt(progress);
  return (
    <View style={styles.wrap} accessibilityLabel={`Rider is ${Math.round(progress * 100)} percent of the way`}>
      <Svg width="100%" height="100%" viewBox="0 0 370 340" preserveAspectRatio="xMidYMid slice">
        <Rect x="0" y="0" width="370" height="340" fill="#EAF3F1" />
        <G opacity={0.9}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Rect key={`b${i}`} x={60 + i * 62} y={140} width={44} height={60} rx={6} fill="#DCEAE6" />
          ))}
          {[0, 1, 2].map((i) => (
            <Rect key={`c${i}`} x={180 + i * 60} y={240} width={46} height={70} rx={6} fill="#DCEAE6" />
          ))}
          <Rect x={70} y={30} width={150} height={70} rx={10} fill="#D2EBDD" />
        </G>
        {[60, 130, 200, 270].map((v) => (
          <Path key={`h${v}`} d={`M0 ${v} H370`} stroke="#FFFFFF" strokeWidth={10} />
        ))}
        {[40, 150, 260].map((v) => (
          <Path key={`v${v}`} d={`M${v} 0 V340`} stroke="#FFFFFF" strokeWidth={10} />
        ))}
        <Path d={ROUTE} stroke={colors.accent} strokeWidth={5} fill="none" strokeLinejoin="round" strokeDasharray="1 0" />
        <Circle cx={40} cy={300} r={10} fill={colors.primary} />
        <Circle cx={40} cy={300} r={4} fill={colors.white} />
        <Circle cx={330} cy={50} r={12} fill={colors.danger} />
        <Circle cx={330} cy={50} r={5} fill={colors.white} />
        <Circle cx={x} cy={y} r={16} fill={colors.white} stroke={colors.accent} strokeWidth={3} />
        <Circle cx={x} cy={y} r={7} fill={colors.accent} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 300, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
});
