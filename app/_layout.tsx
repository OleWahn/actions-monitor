import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0d1117',
          },
          headerTintColor: '#c9d1d9',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#0d1117',
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'GitHub Actions Monitor',
            headerShown: true
          }}
        />
      </Stack>
    </>
  );
}
