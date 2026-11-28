import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/components/HomeScreen';
import { SnackbarProvider } from './src/m3/components';
import { M3Provider, useM3 } from './src/m3/theme';

function Shell() {
  const { dark, colors } = useM3();
  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: colors.surface }}>
      <StatusBar style={dark ? 'light' : 'dark'} translucent backgroundColor="transparent" />
      <SnackbarProvider>
        <HomeScreen />
      </SnackbarProvider>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <M3Provider mode="auto">
      <Shell />
    </M3Provider>
  );
}
