// The app icon, in parts that can move. Coordinates are the icon's own (1254 x 1254).
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const BOX = 1254;
/** The notes disappear behind this line, just above the wallet's edge. */
const MOUTH = 461;

type Props = {
  size: number;
  /** 0: tucked away, 1: where the icon has them. Above 1 lifts them out. */
  back: SharedValue<number>;
  front: SharedValue<number>;
  /** Scale of the clasp, 1 at rest. */
  clasp: SharedValue<number>;
  line?: string;
  light?: string;
  deep?: string;
};

export function Wallet({ size, back, front, clasp, line = '#FFFFFF', light = '#4EF89D', deep = '#036A45' }: Props) {
  const k = size / BOX;
  const view = `0 0 ${BOX} ${BOX}`;
  const backMove = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - back.value) * 260 * k }] }));
  const frontMove = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - front.value) * 200 * k }] }));
  const claspMove = useAnimatedStyle(() => ({ transform: [{ scale: clasp.value }] }));
  const note = (x: number, y: number, turn: number) => (
    <Svg width={size} height={size} viewBox={view}>
      <G transform={`translate(${x}, ${y}) rotate(${turn})`}>
        <Rect x={22} y={22} width={462} height={380} rx={28} fill={deep} stroke={light} strokeWidth={44} />
      </G>
    </Svg>
  );
  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: size }}>
      {/* The clip reaches far above the icon, so notes can also fall in from outside it. */}
      <View style={[styles.clip, { top: -size * 2, height: size * 2 + MOUTH * k }]}>
        <Animated.View style={[styles.part, { top: size * 2 }, backMove]}>{note(350, 422, -22.5)}</Animated.View>
        <Animated.View style={[styles.part, { top: size * 2 }, frontMove]}>{note(418, 462, -14.5)}</Animated.View>
      </View>
      <Svg width={size} height={size} viewBox={view} style={StyleSheet.absoluteFill}>
        <Path d="M967 601 V591 A85 85 0 0 0 882 506 H369 A85 85 0 0 0 284 591 V863 A85 85 0 0 0 369 948 H882 A85 85 0 0 0 967 863 V850" stroke={line} strokeWidth={44} fill="none" />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [size * 0.715, size * 0.579, 0] }, claspMove]}>
        <Svg width={size} height={size} viewBox={view}>
          <Path d="M857 639 H977 A47 47 0 0 1 1024 686 V765 A47 47 0 0 1 977 812 H857 A86.5 86.5 0 0 1 857 639 Z" stroke={line} strokeWidth={42} fill="none" />
          <Circle cx={874} cy={726} r={39.5} fill={line} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  part: { position: 'absolute', left: 0 },
});
