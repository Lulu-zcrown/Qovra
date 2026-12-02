import { router, useLocalSearchParams } from 'expo-router';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { resources } from '@/data/catalog';
import { colors } from '@/theme/tokens';

export default function Article() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const r = resources[slug] ?? resources['work-stress'];
  return (
    <Screen footer={<Button title="Back to resources" variant="outline" onPress={() => router.back()} />}>
      <Header />
      <Text variant="title" style={{ fontSize: 26, marginBottom: 16 }}>{r.title}</Text>
      <Card>
        {r.body.split('\n\n').map((p, i) => (
          <Text key={i} variant="body" style={{ color: colors.text, fontSize: 15, lineHeight: 24, marginBottom: 12 }}>
            {p}
          </Text>
        ))}
      </Card>
      <Text variant="small" style={{ marginTop: 16 }}>
        These tips are general support, not medical advice. If you’re struggling, message your care team.
      </Text>
    </Screen>
  );
}
