import { Redirect } from 'expo-router';
import type { LandingLanguage } from './copy';

export default function Landing(_props: { language: LandingLanguage }) {
  return <Redirect href="/login" />;
}
