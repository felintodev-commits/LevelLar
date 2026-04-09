import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ApprovalsScreen } from '../screens/admin/ApprovalsScreen';
import { TasksScreen } from '../screens/admin/TasksScreen';
import { FamilyScreen } from '../screens/admin/FamilyScreen';
import { RaffleScreen } from '../screens/admin/RaffleScreen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type AdminTabParamList = {
  Aprovações: undefined;
  Tarefas: undefined;
  Família: undefined;
  Sorteio: undefined;
};

const Tab = createBottomTabNavigator<AdminTabParamList>();

const ACCENT = '#4F46E5';
const INACTIVE = '#9CA3AF';

export function AdminTabNavigator() {
  const insets = useSafeAreaInsets();
  const TAB_HEIGHT = 62;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: INACTIVE,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          borderTopWidth: 1,
          height: TAB_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom || 8,
          paddingTop: 6,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        // Padding extra no conteúdo para não ficar atrás da Tab Bar
        contentStyle: {
          paddingBottom: TAB_HEIGHT + insets.bottom,
        },
        tabBarIcon: ({ color, size }) => {
          const icons: Record<string, string> = {
            'Aprovações': 'checkmark-circle-outline',
            'Tarefas':    'clipboard-outline',
            'Família':    'people-outline',
            'Sorteio':    'gift-outline',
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
      <Tab.Screen name="Aprovações" component={ApprovalsScreen} />
      <Tab.Screen name="Tarefas"    component={TasksScreen} />
      <Tab.Screen name="Família"    component={FamilyScreen} />
      <Tab.Screen name="Sorteio"    component={RaffleScreen} />
    </Tab.Navigator>
  );
}