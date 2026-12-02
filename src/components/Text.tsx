import { Text as RNText, TextProps, TextStyle } from 'react-native';

import { type } from '@/theme/tokens';

type Variant = keyof typeof type;

export function Text({
  variant = 'body',
  style,
  color,
  center,
  ...rest
}: TextProps & { variant?: Variant; color?: string; center?: boolean }) {
  const extra: TextStyle = { ...(color ? { color } : null), ...(center ? { textAlign: 'center' as const } : null) };
  return <RNText {...rest} style={[type[variant], extra, style]} />;
}
