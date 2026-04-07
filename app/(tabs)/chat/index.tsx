import { StyleSheet, TextInput, FlatList, TouchableOpacity, ActivityIndicator, View } from 'react-native';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { collection, onSnapshot, query, orderBy, limit, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function ChatIndex() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [lastMessages, setLastMessages] = useState<Record<string, string>>({});
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const usersArr = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(u => u.id !== user.uid);
      setUsers(usersArr);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Fetch current user's friend list
  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setFriendUids(docSnap.data().friends || []);
      }
    });
    return () => unsubscribe();
  }, [user]);

  // Listen for the last message of each potential conversation
  useEffect(() => {
    if (!user || users.length === 0) return;

    const unsubscribes = users.map(otherUser => {
      // Use the same consistent Chat ID logic as startChat
      const chatId = [user.uid, otherUser.id].sort().join('_');
      const q = query(
        collection(db, "chats", chatId, "messages"),
        orderBy("createdAt", "desc"),
        limit(1)
      );

      return onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          setLastMessages(prev => ({
            ...prev,
            [otherUser.id]: snapshot.docs[0].data().text
          }));
        }
      });
    });

    return () => unsubscribes.forEach(unsub => unsub());
  }, [users, user?.uid]);

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startChat = (otherUser: any) => {
    if (!user) return; // 🛡️ Add safety check

    // Generate a consistent Chat ID based on sorted UIDs
    const chatId = [user.uid, otherUser.id].sort().join('_');
    router.push({
      pathname: '/chat/[id]',
      params: { id: chatId, otherUserName: otherUser.name || otherUser.email }
    });
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
           <IconSymbol name="chevron.right" size={24} color="#007AFF" style={{ transform: [{ rotate: '180deg' }] }} />
           <ThemedText type="link">Back</ThemedText>
        </TouchableOpacity>
        <ThemedText type="title">Messages</ThemedText>
      </ThemedView>

      <TextInput
        placeholder="Search users by name or email..."
        style={styles.searchBar}
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholderTextColor="#888"
      />

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.userCard} onPress={() => startChat(item)}>
              <View style={styles.avatar}>
                <ThemedText style={styles.avatarText}>{(item.name || item.email)[0].toUpperCase()}</ThemedText>
              </View>
              {friendUids.includes(item.id) && (
                <View style={styles.friendBadge}>
                  <ThemedText style={styles.friendBadgeText}>Friend</ThemedText>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <ThemedText type="defaultSemiBold">{item.name || 'Unknown User'}</ThemedText>
                </View>
                <ThemedText style={styles.lastMessageText} numberOfLines={1}>
                  {lastMessages[item.id] || 'No messages yet'}
                </ThemedText>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <ThemedText style={styles.emptyText}>No users found.</ThemedText>
          }
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 15 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  searchBar: {
    backgroundColor: 'rgba(150, 150, 150, 0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: 'inherit',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.2)',
  },
  userCard: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(150, 150, 150, 0.05)',
    marginBottom: 10,
    gap: 15,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: 'white', fontWeight: 'bold' },
  lastMessageText: { fontSize: 13, opacity: 0.6, marginTop: 2 },
  emptyText: { textAlign: 'center', marginTop: 20, opacity: 0.5 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  friendBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#34C759',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 99,
  },
  friendBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});