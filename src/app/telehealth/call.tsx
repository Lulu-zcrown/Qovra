import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
import { doctors } from '@/data/catalog';
import { pad } from '@/lib/dates';
import { colors } from '@/theme/tokens';

/**
 * Video consultation screen. Your own camera preview is live; connecting to the
 * provider needs a video service (for example Daily or Agora) wired in here.
 */
export default function VideoCall() {
  const { doctor: doctorId } = useLocalSearchParams<{ doctor?: string }>();
  const insets = useSafeAreaInsets();
  const doctor = doctors.find((d) => d.id === doctorId) ?? doctors[1];
  const [permission, requestPermission] = useCameraPermissions();
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [speaker, setSpeaker] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' && permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [permission, requestPermission]);

  useEffect(() => {
    const c = setTimeout(() => setConnected(true), 2500);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearTimeout(c);
      clearInterval(t);
    };
  }, []);

  const showCamera = Platform.OS !== 'web' && cameraOn && permission?.granted;

  return (
    <View style={styles.root}>
      <Image source={doctor.photo} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={connected ? 0 : 12} />
      <LinearGradient colors={['rgba(0,0,0,0.55)', 'transparent', 'transparent', 'rgba(0,0,0,0.7)']} style={StyleSheet.absoluteFill} />

      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.round} accessibilityLabel="Minimise call">
          <Ionicons name="chevron-back" size={22} color={colors.white} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text variant="label" color={colors.white}>{doctor.name}</Text>
          <Text variant="small" color="rgba(255,255,255,0.85)">
            {connected ? `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}` : 'Connecting…'}
          </Text>
        </View>
        <Pressable onPress={() => setCameraOn((v) => !v)} style={styles.round} accessibilityLabel={cameraOn ? 'Turn camera off' : 'Turn camera on'}>
          <Ionicons name="camera-reverse-outline" size={22} color={colors.white} />
        </Pressable>
      </View>

      <View style={[styles.self, { bottom: insets.bottom + 130 }]}>
        {showCamera ? (
          <CameraView style={StyleSheet.absoluteFill} facing="front" />
        ) : (
          <View style={styles.selfOff}>
            <Ionicons name={cameraOn ? 'person' : 'videocam-off'} size={28} color={colors.white} />
          </View>
        )}
      </View>

      {!connected ? null : (
        <View style={[styles.notice, { top: insets.top + 70 }]}>
          <Ionicons name="lock-closed" size={12} color={colors.white} />
          <Text variant="small" color={colors.white}>Private call. Not recorded.</Text>
        </View>
      )}

      <View style={[styles.controls, { paddingBottom: insets.bottom + 24 }]}>
        <Control onPress={() => setSpeaker((v) => !v)} active={speaker} label={speaker ? 'Speaker on' : 'Speaker off'}>
          <MaterialCommunityIcons name={speaker ? 'volume-high' : 'volume-off'} size={24} color={speaker ? colors.text : colors.white} />
        </Control>
        <Control onPress={() => setMuted((v) => !v)} active={!muted} label={muted ? 'Unmute' : 'Mute'}>
          <Ionicons name={muted ? 'mic-off' : 'mic'} size={24} color={!muted ? colors.text : colors.white} />
        </Control>
        <Control onPress={() => setCameraOn((v) => !v)} active={cameraOn} label={cameraOn ? 'Camera off' : 'Camera on'}>
          <Ionicons name={cameraOn ? 'videocam' : 'videocam-off'} size={24} color={cameraOn ? colors.text : colors.white} />
        </Control>
        <Pressable onPress={() => router.back()} style={styles.end} accessibilityLabel="End call">
          <MaterialCommunityIcons name="phone-hangup" size={28} color={colors.white} />
        </Pressable>
      </View>
    </View>
  );
}

function Control({ children, onPress, active, label }: { children: React.ReactNode; onPress: () => void; active: boolean; label: string }) {
  return (
    <Pressable onPress={onPress} style={[styles.ctrl, active ? { backgroundColor: colors.white } : { backgroundColor: 'rgba(255,255,255,0.25)' }]} accessibilityLabel={label} accessibilityRole="button">
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1F24' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  self: { position: 'absolute', right: 20, width: 120, height: 200, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: '#24414A' },
  selfOff: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notice: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' },
  ctrl: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  end: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
});
