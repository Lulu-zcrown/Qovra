import { Redirect } from 'expo-router';

import { useStore } from '@/lib/store';

/** Decides where to send the person based on how far through setup they are. */
export default function Index() {
  const { session, profile, pinSet, locked } = useStore();
  if (!session || !profile) return <Redirect href="/welcome" />;
  if (profile.avatar < 0) return <Redirect href={profile.anonymous ? '/onboarding/anonymous' : '/onboarding/avatar'} />;
  if (!pinSet) return <Redirect href="/onboarding/pin" />;
  if (!profile.onboarded) return <Redirect href="/onboarding/questions" />;
  if (locked) return <Redirect href="/unlock" />;
  return <Redirect href="/home" />;
}
