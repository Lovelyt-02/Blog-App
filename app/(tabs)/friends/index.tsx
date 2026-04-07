import { StyleSheet, TouchableOpacity, ScrollView, View, ActivityIndicator } from 'react-native';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { collection, query, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function FriendsScreen() {
  const { user } = useAuth();
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    // Watch current user's document for friend list updates
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        setFriendUids(docSnap.data().friends || []);
      }
    }, (error) => {
      console.error("User Doc Error:", error);
    });

    // Watch all users collection for suggestions
    const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const users = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(u => u.id !== user.uid); // Filter out current user
      setAllUsers(users);
      setLoading(false);
    }, (error) => {
      console.error("All Users Fetch Error:", error);
      setLoading(false);
    });

    return () => {
      unsubscribeUser();
      unsubscribeUsers();
    };
  }, [user]);

  const addFriend = async (friendId: string) => {
    if (!user) return;
    try {
      const userDocRef = doc(db, "users", user.uid);
      await updateDoc(userDocRef, {
        friends: arrayUnion(friendId)
      });
    } catch (error) {
      console.error("Error adding friend:", error);
    }
  };

  const removeFriend = async (friendId: string) => {
    if (!user) return;
    try {
      const userDocRef = doc(db, "users", user.uid);
      await updateDoc(userDocRef, {
        friends: arrayRemove(friendId)
      });
    } catch (error) {
      console.error("Error removing friend:", error);
    }
  };

  const friends = allUsers.filter(u => friendUids.includes(u.id));
  const suggestions = allUsers.filter(u => !friendUids.includes(u.id));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <ThemedText type="title" style={styles.header}>Friends List</ThemedText>

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 20 }} />
      ) : (
        <>
      
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Your Friends ({friends.length})</ThemedText>
        {friends.length === 0 ? (
          <ThemedText style={styles.emptyText}>No friends yet.</ThemedText>
        ) : (
          friends.map(friend => (
            <ThemedView key={friend.id} style={styles.userCard}>
              <TouchableOpacity 
                style={{ flex: 1 }} 
                onPress={() => router.push({ pathname: '/friends/[id]', params: { id: friend.id } })}
              >
                <ThemedText style={styles.emailText}>{friend.name || friend.email}</ThemedText>
                {friend.profession ? (
                  <ThemedText style={styles.professionText}>{friend.profession}</ThemedText>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity style={styles.removeButton} onPress={() => removeFriend(friend.id)}>
                <ThemedText style={styles.removeButtonText}>Remove</ThemedText>
              </TouchableOpacity>
            </ThemedView>
          ))
        )}
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Suggestions</ThemedText>
        {suggestions.length === 0 ? (
          <ThemedText style={styles.emptyText}>No more users to suggest.</ThemedText>
        ) : (
          suggestions.map(item => (
            <ThemedView key={item.id} style={styles.userCard}>
              <TouchableOpacity 
                style={{ flex: 1 }} 
                onPress={() => router.push({ pathname: '/friends/[id]', params: { id: item.id } })}
              >
                <ThemedText style={styles.emailText}>{item.name || item.email}</ThemedText>
                {item.profession ? (
                  <ThemedText style={styles.professionText}>{item.profession}</ThemedText>
                ) : null}
              </TouchableOpacity>
              <TouchableOpacity style={styles.addButton} onPress={() => addFriend(item.id)}>
                <ThemedText style={styles.addButtonText}>Add</ThemedText>
              </TouchableOpacity>
            </ThemedView>
          ))
        )}
      </ThemedView>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    marginBottom: 20,
  },
  section: {
    marginBottom: 30,
    gap: 12,
  },
  sectionTitle: {
    marginBottom: 8,
  },
  userCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(150, 150, 150, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.2)',
  },
  emailText: {
    fontSize: 16,
    flex: 1,
  },
  professionText: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  statusText: {
    fontSize: 14,
    opacity: 0.5,
  },
  addButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  removeButtonText: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  emptyText: {
    opacity: 0.5,
    fontStyle: 'italic',
  },
});