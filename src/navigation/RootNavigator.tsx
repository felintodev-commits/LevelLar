// src/navigation/RootNavigator.tsx
import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';

// Importação das Telas/Navigators
import { LoginScreen } from '../screens/admin/LoginScreen';
import { OnboardingScreen } from '../screens/admin/OnboardingScreen';
import { AdminTabNavigator } from './AdminTabNavigator';
import { ChildTabNavigator } from './ChildTabNavigator';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { user, loading } = useAuth();

  // 1. Splash Screen / Loading
  // Essencial para evitar que o app mostre a tela de login por 1s antes de autenticar
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  // 2. Fluxo Deslogado
  // Se não houver objeto user, a única rota possível é o Login
  if (!user) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={LoginScreen} />
      </Stack.Navigator>
    );
  }

  /**
   * 3. Fluxo de Onboarding (A TRAVA CRUCIAL)
   * Usamos a dupla negação (!!) para garantir que:
   * null, undefined ou "" (string vazia) sejam tratados como FALSE.
   * Se o usuário logou mas ainda não criou ou entrou em um clã, 
   * ele fica preso no Onboarding.
   */
  const hasFamily = !!user.familyId;

  if (!hasFamily) {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      </Stack.Navigator>
    );
  }

  /**
   * 4. Fluxo Principal
   * Só chegamos aqui se:
   * a) O usuário está autenticado.
   * b) O documento no Firestore foi lido com sucesso.
   * c) O familyId existe e é válido.
   */
  return user.role === 'admin' ? <AdminTabNavigator /> : <ChildTabNavigator />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FF', // Cor de fundo padrão do seu app
  },
});