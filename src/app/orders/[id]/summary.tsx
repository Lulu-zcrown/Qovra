import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { BigButton, Box } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { deliveryAgent, pharmacies } from '@/data/catalog';
import { longDate } from '@/lib/dates';
import { statusLabel } from '@/lib/orders';
import { useStore } from '@/lib/store';
import { colors, fonts, shadow } from '@/theme/tokens';

const ink = '#16363D';

// "Delivery Summary" frame.
export default function DeliverySummary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, upsert } = useStore();
  const order = orders.find((o) => o.id === id);
  const [text, setText] = useState(order?.feedback?.text ?? '');
  const [sent, setSent] = useState(false);
  if (!order) return null;
  const pickup = order.method === 'pickup';
  const pharmacy = pharmacies.find((p) => p.id === order.pharmacyId) ?? pharmacies[0];

  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', gap: 26, paddingHorizontal: 12 }}>
          <BigButton
            title="Submit feedback"
            style={{ flex: 1.7 }}
            onPress={async () => {
              await upsert('orders', { ...order, feedback: { rating: order.feedback?.rating ?? 0, text: text.trim() } });
              setSent(true);
            }}
          />
          <Pressable style={styles.exit} onPress={() => router.replace('/delivery')} accessibilityRole="button">
            <Text style={styles.exitText}>Exit</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.head}>
        <Pressable
          onPress={() => router.replace('/delivery')}
          accessibilityRole="button"
          accessibilityLabel="Back to logistics"
          hitSlop={10}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={22} color={ink} />
        </Pressable>
        <Text style={styles.title}>{pickup ? 'Pick Up Summary' : 'Delivery Summary'}</Text>
      </View>
      <Box style={[styles.card, shadow.card]}>
        <Text style={styles.strong}>Order ID · {order.code}</Text>
        <Text style={[styles.label, { marginTop: 26 }]}>MEDICATION(S)</Text>
        <Text style={[styles.strong, { marginTop: 10 }]}>
          {order.medicationName} ({order.packs} PACK{order.packs > 1 ? 'S' : ''})
        </Text>
        <View style={styles.statusRow}>
          <View style={styles.dot} />
          <Text style={styles.strong}>STATUS : {statusLabel[order.status]}</Text>
        </View>
        {pickup ? (
          <Text style={[styles.line, { marginTop: 26 }]}>Pharmacy: {pharmacy.name}</Text>
        ) : (
          <>
            <Text style={[styles.line, { marginTop: 26 }]}>Delivery Agent: {deliveryAgent.name}</Text>
            <Text style={[styles.line, { marginTop: 12 }]}>Contact: {deliveryAgent.phone}</Text>
          </>
        )}
        <Text style={[styles.line, { marginTop: 26 }]}>
          {pickup ? 'Pick up' : 'Delivery'} Date: {longDate(new Date(order.deliveredAt ?? order.scheduledFor))}.
        </Text>
      </Box>

      <Text style={styles.question}>How was your {pickup ? 'pick up' : 'delivery'} experience?</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Delivery was discreet and on time."
        placeholderTextColor="#16363D"
        multiline
        style={styles.input}
        accessibilityLabel={`How was your ${pickup ? 'pick up' : 'delivery'} experience?`}
      />
      <InfoSheet
        visible={sent}
        onClose={() => setSent(false)}
        title="Thank you for your feedback"
        body="It helps us keep deliveries discreet and on time."
        actionLabel="Back to logistics"
        onAction={() => {
          setSent(false);
          router.replace('/delivery');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 34, marginBottom: 24 },
  backBtn: { width: 52, height: 44, justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: ink },
  card: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 40 },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: ink },
  label: { fontFamily: fonts.regular, fontSize: 11, letterSpacing: 0.3, color: ink },
  line: { fontFamily: fonts.regular, fontSize: 14, color: ink },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 28 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#5FB3C4' },
  question: { fontFamily: fonts.semibold, fontSize: 16, color: ink, marginTop: 30, marginBottom: 28 },
  input: {
    minHeight: 118,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingHorizontal: 12,
    paddingVertical: 48,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: ink,
    textAlignVertical: 'center',
    outlineStyle: 'none',
  } as object,
  exit: {
    flex: 1,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitText: { fontFamily: fonts.semibold, fontSize: 14, color: ink },
});
