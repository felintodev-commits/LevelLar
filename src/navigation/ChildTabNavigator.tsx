import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { MissionsScreen } from '../screens/child/MissionsScreen';
import { MascotScreen } from '../screens/child/MascotScreen';
import { RankingScreen } from '../screens/child/RankingScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; // 👈 Import necessário

export type ChildTabParamList = {
  Tarefas: undefined;
  Mascote: undefined;
  Ranking: undefined;
};

const Tab = createBottomTabNavigator();
const ACCENT = '#4F46E5';
const INACTIVE = '#9CA3AF';

export function ChildTabNavigator() {
  // 👈 Pega as medidas da tela (especialmente a barra de navegação inferior)
  const insets = useSafeAreaInsets();
  const TAB_HEIGHT = 62;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: INACTIVE,
        
        // 👈 Estilo padronizado com o Admin
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          borderTopWidth: 1,
          position: 'absolute', // Faz a barra flutuar sobre o conteúdo
          height: TAB_HEIGHT + insets.bottom, // Altura total considerando a barra do Android
          paddingBottom: insets.bottom || 8, // Espaço interno inferior dinâmico
          paddingTop: 6,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
        
        // 👈 Garante que o conteúdo das telas não fique escondido atrás da barra
        contentStyle: {
          paddingBottom: TAB_HEIGHT + insets.bottom,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            'Tarefas': 'flash-outline',
            'Mascote': 'heart-outline',
            'Ranking': 'trophy-outline',
          };
          return (
            <Ionicons
              name={icons[route.name] as any}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Tarefas" component={MissionsScreen} />
      <Tab.Screen name="Mascote" component={MascotScreen} />
      <Tab.Screen name="Ranking" component={RankingScreen} />
    </Tab.Navigator>
  );
}