import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DailyBackup } from '@/components/DailyBackup';
import { ProjectsProvider } from '@/lib/ProjectsContext';
import { colors, fonts } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  if (!loaded && !error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.charcoal900, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.yellow500} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ProjectsProvider>
        <DailyBackup />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.charcoal900 },
            headerTintColor: colors.white,
            headerTitleStyle: { fontFamily: fonts.headingBold, fontSize: 18 },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.canvas },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Projects' }} />
          <Stack.Screen name="project-form" options={{ presentation: 'modal', title: 'Project' }} />
          <Stack.Screen name="backup" options={{ title: 'Backup' }} />
          <Stack.Screen name="project/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="project/[id]/stage-form" options={{ presentation: 'modal', title: 'Stage' }} />
          <Stack.Screen name="project/[id]/stage/[stageId]/index" options={{ title: '' }} />
          <Stack.Screen name="project/[id]/stage/[stageId]/entry" options={{ presentation: 'modal', title: 'Entry' }} />
          <Stack.Screen name="project/[id]/stage/[stageId]/agreement-form" options={{ presentation: 'modal', title: 'Agreement' }} />
          <Stack.Screen name="project/[id]/stage/[stageId]/agreement/[agreementId]" options={{ title: '' }} />
          <Stack.Screen name="project/[id]/stage/[stageId]/extra" options={{ presentation: 'modal', title: 'Extra work' }} />
          <Stack.Screen name="project/[id]/subcontractors" options={{ title: 'Subcontractors' }} />
        </Stack>
      </ProjectsProvider>
    </SafeAreaProvider>
  );
}
