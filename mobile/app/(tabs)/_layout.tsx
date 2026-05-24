import { Tabs } from 'expo-router';
import { Platform, Text } from 'react-native';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: '#95A5A6',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#ECF0F1',
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="🏠" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: 'Citas',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="📅" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="medical-history"
        options={{
          title: 'Historial',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="📋" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="medications"
        options={{
          title: 'Medicamentos',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="💊" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="telemedicine"
        options={{
          title: 'Video',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="📹" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}

// Simple emoji-based tab icon component
function TabIcon({ name, size }: { name: string; color: string; size: number }) {
  return (
    <Text style={{ fontSize: size * 0.9, lineHeight: size + 4 }}>{name}</Text>
  );
}
