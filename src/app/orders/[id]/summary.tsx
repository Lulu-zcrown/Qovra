import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { deliveryAgent } from '@/data/catalog';
import { longDate } from '@/lib/dates';
import { statusLabel } from '@/lib/orders';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function DeliverySummary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, upsert } = useStore();
  const order = orders.find((o) => o.id === id);
  const [rating, setRating] = useState(order?.feedback?.rating ?? 0);
  const [text, setText] = useState(order?.feedback?.text ?? '');
  const [sent, setSent] = useState(false);
  if (!order) return null;

  return (
    <Screen
      footer={
        <View style={{ gap: 12 }}>
          <Button
            title="Submit feedback"
            disabled={!rating}
            onPress={async () => {
              await upsert('orders', { ...order, feedback: { rating, text: text.trim() } });
              setSent(true);
            }}
          />
          <TextLink title="Exit" color={colors.textMuted} onPress={() => router.replace('/delivery')} />
        </View>
      }>
      <Header title="Delivery Summary" />
      <Card style={{ gap: 10 }}>
        <Text variant="heading">Order ID · {order.code}</Text>
        <Text variant="smallStrong" color={colors.textMuted}>MEDICATION(S)</Text>
        <Text variant="bodyStrong">{order.medicationName} ({order.packs} PACK{order.packs > 1 ? 'S' : ''})</Text>
        <Text variant="bodyStrong">STATUS : {statusLabel[order.status]}</Text>
        {order.method === 'delivery' ? (
          <Text variant="small">Delivery Agent: {deliveryAgent.name} · Contact: {deliveryAgent.phone}</Text>
        ) : null}
        <Text variant="small">
          {order.method === 'delivery' ? 'Delivery' : 'Pick up'} Date: {longDate(new Date(order.deliveredAt ?? order.scheduledFor))}.
        </Text>
      </Card>

      <Text variant="heading" style={{ marginTop: 24, marginBottom: 12 }}>
        How was your {order.method === 'delivery' ? 'delivery' : 'pick up'} experience?
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }} accessibilityRole="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setRating(n)} accessibilityRole="radio" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} accessibilityState={{ selected: rating === n }} hitSlop={4}>
            <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={34} color={n <= rating ? '#F5B301' : colors.textSubtle} />
          </Pressable>
        ))}
      </View>
      <Field placeholder="Delivery was discreet and on time." value={text} onChangeText={setText} multiline />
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
