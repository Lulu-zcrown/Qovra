import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton } from '@/components/Flow';
import { Popup } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { deliveryAgent } from '@/data/catalog';
import { timeOf } from '@/lib/dates';
import { handoverCode, liveStatus } from '@/lib/orders';
import { useStore } from '@/lib/store';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme/tokens';

const ink = '#16363D';
const driverPhoto = require('@/assets/images/design/driver.jpg');

// "Track delivery" frames (iPhone 14 & 15 Pro - 1 and - 2) and the "Driver is here!" pop up.
export default function Track() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, backend, upsert } = useStore();
  const insets = useSafeAreaInsets();
  const now = useNow(2000);
  const order = orders.find((o) => o.id === id);
  const [arrivedPopup, setArrivedPopup] = useState(false);
  const shown = useRef(false);
  const status = order ? liveStatus(order, backend, now) : 'pending';

  useEffect(() => {
    if (status === 'arrived' && !shown.current) {
      shown.current = true;
      setArrivedPopup(true);
    }
  }, [status]);

  if (!order) return null;
  const arrived = status === 'arrived' || status === 'delivered';
  const moving = status === 'in_transit' || arrived;
  const confirmed = status !== 'pending';

  const confirmDelivery = async () => {
    await upsert('orders', { ...order, status: 'delivered', deliveredAt: new Date().toISOString() });
    router.replace({ pathname: '/orders/[id]/summary', params: { id: order.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.top, { paddingTop: insets.top + 40 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/delivery'))}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={28} color={colors.white} />
        </Pressable>
        <Text style={styles.topTitle}>Track delivery</Text>
      </View>

      <Image
        source={arrived ? require('@/assets/images/design/map-arrived.jpg') : require('@/assets/images/design/map-transit.jpg')}
        style={{ flex: 1 }}
        contentFit="cover"
        contentPosition="top"
        accessibilityLabel={moving ? 'Map showing the rider on the way to you' : 'Map of your delivery route'}
      />

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
          {arrived ? (
            <>
              <Text style={styles.here}>Driver is here!</Text>
              <View style={styles.rule} />
              <Text style={styles.correspond}>Code must correspond</Text>
              <Text style={styles.code} accessibilityLabel={`Handover code ${handoverCode(order).split('').join(' ')}`}>
                {handoverCode(order)}
              </Text>
              <View style={styles.driver}>
                <Image source={driverPhoto} style={styles.driverPhoto} accessibilityLabel="Your rider" />
                <View style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <Text style={styles.driverText}>{deliveryAgent.name}</Text>
                    <Text style={styles.driverText}>{deliveryAgent.rating}</Text>
                    <Ionicons name="star" size={14} color="#F5A623" style={{ marginLeft: -8 }} />
                  </View>
                  <Text style={styles.driverText}>{deliveryAgent.car.replace(' (', '(').replace('Red)', 'RED)')}</Text>
                  <Text style={styles.driverText}>{deliveryAgent.plate}</Text>
                </View>
              </View>
              {status === 'arrived' ? <BigButton title="Confirm Delivery" onPress={confirmDelivery} style={{ marginTop: 22 }} /> : null}
            </>
          ) : (
            <>
              <Text style={styles.expected}>Expected time of delivery : {timeOf(new Date(order.scheduledFor)).toLowerCase()}</Text>
              <Text style={[styles.agent, { marginTop: 18 }]}>Delivery Agent: {deliveryAgent.name.split(' ')[0].toLowerCase()}</Text>
              <Text style={styles.agent}>Contact: {deliveryAgent.phone}</Text>
              <View style={styles.timeline}>
                <View style={styles.line} />
                <Step on={confirmed} label={confirmed ? 'Confirmed Request' : 'Waiting for the pharmacy to confirm'} />
                <Step on={moving} label={'Rider is on his way, Be\nAlert!'} gap={28} />
                <Step on={arrived} label="" gap={36} />
              </View>
              {!backend && !moving ? <Text style={styles.note}>This preview moves your order along by itself over the next minute or so.</Text> : null}
              <BigButton
                title="Confirm Delivery"
                onPress={confirmDelivery}
                disabled={!moving}
                style={{ marginTop: 14, borderWidth: 1, borderColor: '#94A3B8' }}
              />
            </>
          )}
        </ScrollView>
      </View>

      <Popup
        visible={arrivedPopup}
        onClose={() => setArrivedPopup(false)}
        title="Driver is here!"
        image={<Image source={driverPhoto} style={styles.popupPhoto} accessibilityLabel="Your rider" />}
      />
    </View>
  );
}

function Step({ on, label, gap = 0 }: { on: boolean; label: string; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: gap }}>
      <View style={[styles.dot, { backgroundColor: on ? '#5FB3C4' : '#B8BCC2' }]} />
      {label ? <Text style={styles.stepText}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: colors.primary, paddingBottom: 38, alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: 16, bottom: 34 },
  topTitle: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: 0.8, color: colors.white },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    paddingHorizontal: 24,
    paddingTop: 26,
    maxHeight: '58%',
  },
  expected: { fontFamily: fonts.regular, fontSize: 15, color: ink },
  agent: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 19, color: ink },
  timeline: { marginTop: 14, marginBottom: 6 },
  line: { position: 'absolute', left: 7, top: 10, bottom: 8, width: 1, backgroundColor: '#B8BCC2' },
  dot: { width: 15, height: 15, borderRadius: 8, marginTop: 1 },
  stepText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: ink },
  note: { fontFamily: fonts.regular, fontSize: 11, color: '#61777D', marginTop: 6 },
  here: { fontFamily: fonts.semibold, fontSize: 19, letterSpacing: 0.5, color: ink, textAlign: 'center' },
  rule: { height: 1, backgroundColor: '#DDE7E8', marginTop: 20, marginBottom: 18 },
  correspond: { fontFamily: fonts.regular, fontSize: 14, letterSpacing: 0.6, color: ink, textAlign: 'center' },
  code: { fontFamily: fonts.bold, fontSize: 26, letterSpacing: 8, color: colors.primary, textAlign: 'center', marginTop: 8 },
  driver: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 24 },
  driverPhoto: { width: 56, height: 56, borderRadius: 28 },
  driverText: { fontFamily: fonts.regular, fontSize: 12, letterSpacing: 0.4, color: ink },
  popupPhoto: { width: 83, height: 83, borderRadius: 24, marginBottom: 20 },
});
