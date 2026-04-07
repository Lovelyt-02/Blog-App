import { Tabs, useRouter, usePathname } from 'expo-router';
import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const pathname = usePathname();

  // Hide FAB and Title when inside a specific chat conversation
  const isChatDetail = pathname.includes('/chat/') && pathname !== '/chat';

  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: true,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />

      {/* <Tabs.Screen
        name="video"
        options={{
          title: 'Video',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="video.fill" color={color} />,
        }}
      /> */}
      <Tabs.Screen
        name="friends/[id]"
        options={{
          href: null, // 🚀 THIS HIDES IT FROM TAB BAR
        }}
      />
      <Tabs.Screen
        name="friends/index"
        options={{
          title: 'Friends',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={28} name="person.2.fill" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="post"
        options={{
          title: 'Post',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="plus" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="person.fill" color={color} />,
        }}
      />
       <Tabs.Screen
        name="explore"
        options={{
          title: 'Help',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="questionmark.circle.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat/index"
        options={{ 
          title: 'Messages',
          href: null,
        }}
      />
      <Tabs.Screen
        name="chat/[id]"
        options={{ 
          href: null,
          headerShown: false, // Hide default header to use custom one in [id].tsx
        }}
      />
    </Tabs>
    
    {!isChatDetail && (
      <TouchableOpacity
        onPress={() => router.push('/chat')}
        style={styles.fab}
      >
        <IconSymbol
          name="bubble.right.fill"
          size={24}
          color="#fff"
        />
      </TouchableOpacity>
    )}
    </View>
  );
}
const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : Platform.OS === 'android' ? 50 : 10, // adjust for status bar
    right: 20,
    width: 45,
    height: 45,
    borderRadius: 30,
    backgroundColor: '#007AFF', // or your theme color
    justifyContent: 'center',
    alignItems: 'center',

    // Shadow (iOS)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,

    // Shadow (Android)
    elevation: 6,
  },
});