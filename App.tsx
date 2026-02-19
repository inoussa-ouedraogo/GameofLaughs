import React from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { enableScreens } from "react-native-screens";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { RootStackParamList } from "./src/navigation/types";
import { WelcomeScreen } from "./src/screens/WelcomeScreen";
import { PermissionScreen } from "./src/screens/PermissionScreen";
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { CalibrationScreen } from "./src/screens/CalibrationScreen";
import { ModeSelectScreen } from "./src/screens/ModeSelectScreen";
import { DuelSetupScreen } from "./src/screens/DuelSetupScreen";
import { DuelResultScreen } from "./src/screens/DuelResultScreen";
import { ImitateSetupScreen } from "./src/screens/ImitateSetupScreen";
import { TogetherSetupScreen } from "./src/screens/TogetherSetupScreen";
import { DailySetupScreen } from "./src/screens/DailySetupScreen";
import { ModeIntroScreen } from "./src/screens/ModeIntroScreen";
import { RecordScreen } from "./src/screens/RecordScreen";
import { ResultsScreen } from "./src/screens/ResultsScreen";
import { ScoreScreen } from "./src/screens/ScoreScreen";
import { StatsScreen } from "./src/screens/StatsScreen";
import { colors } from "./src/theme";

enableScreens();

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: "transparent",
    primary: colors.gold,
    notification: colors.gold,
  },
};

const App = () => {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <StatusBar style="light" />
        <Stack.Navigator
          initialRouteName="Welcome"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: "slide_from_right",
          animationDuration: 250,
          }}
        >
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Permission" component={PermissionScreen} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="Calibration" component={CalibrationScreen} />
          <Stack.Screen name="ModeSelect" component={ModeSelectScreen} />
          <Stack.Screen name="DuelSetup" component={DuelSetupScreen} />
          <Stack.Screen name="DuelResult" component={DuelResultScreen} />
          <Stack.Screen name="ImitateSetup" component={ImitateSetupScreen} />
          <Stack.Screen name="TogetherSetup" component={TogetherSetupScreen} />
          <Stack.Screen name="DailySetup" component={DailySetupScreen} />
          <Stack.Screen name="ModeIntro" component={ModeIntroScreen} />
          <Stack.Screen name="Record" component={RecordScreen} />
          <Stack.Screen name="Results" component={ResultsScreen} />
          <Stack.Screen name="Score" component={ScoreScreen} />
          <Stack.Screen name="Stats" component={StatsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

export default App;
