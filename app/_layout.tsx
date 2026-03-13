import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DataProvider } from '../contexts/DataContext';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <DataProvider>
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
          <Stack.Screen
            name="repo-details"
            options={{
              title: 'Repository Workflows',
              headerShown: true
            }}
          />
        </Stack>
      </DataProvider>
    </GestureHandlerRootView>
  );
}
