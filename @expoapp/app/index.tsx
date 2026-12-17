import { Redirect } from 'expo-router';

// Open the Legis dashboard when the app launches.
export default function Index() {
  return <Redirect href="/(tabs)/home" />;
}
