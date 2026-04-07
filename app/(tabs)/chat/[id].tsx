import { StyleSheet, TextInput, FlatList, TouchableOpacity, KeyboardAvoidingView, Platform, View } from 'react-native';
import React, { useState, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function ConversationScreen() {
  const { id, otherUserName } = useLocalSearchParams<{ id: string, otherUserName: string }>();
  const { user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    const q = query(collection(db, "chats", id, "messages"), orderBy("createdAt", "asc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
      setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
    });

    return () => unsubscribe();
  }, [id]);

  const sendMessage = async () => {
    if (!inputText.trim() || !user || !id) return;
    const text = inputText.trim();
    setInputText('');

    try {
      await addDoc(collection(db, "chats", id, "messages"), {
        text,
        senderId: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ThemedView style={styles.container}>
        <ThemedView style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/chat')}  style={styles.backButton}>
            <IconSymbol name="chevron.left" size={28} color="#007AFF" />
          </TouchableOpacity>
          <View style={styles.profileAvatar}>
            <ThemedText style={styles.avatarText}>{(otherUserName || 'C')[0].toUpperCase()}</ThemedText>
          </View>
          <ThemedText type="subtitle" style={styles.headerTitle}>{otherUserName || 'Chat'}</ThemedText>
        </ThemedView>

        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.senderId === user?.uid ? styles.myBubble : styles.theirBubble]}>
              <ThemedText style={item.senderId === user?.uid ? { color: 'white' } : {}}>{item.text}</ThemedText>
            </View>
          )}
          contentContainerStyle={{ paddingVertical: 10 }}
        />

        <ThemedView style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={inputText}
            onChangeText={setInputText}
            placeholderTextColor="#888"
          />
          <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
             <IconSymbol name="paperplane.fill" size={20} color="white" />
          </TouchableOpacity>
        </ThemedView>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 15, paddingTop: Platform.OS === 'ios' ? 60 : 40 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 10, 
    paddingBottom: 10, 
    borderBottomWidth: 1, 
    borderBottomColor: 'rgba(150, 150, 150, 0.1)',
    gap: 12 
  },
  backButton: { padding: 5, marginLeft: -10 },
  profileAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  headerTitle: { flex: 1 },
  bubble: { maxWidth: '80%', padding: 12, borderRadius: 18, marginBottom: 8 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: '#007AFF', borderBottomRightRadius: 4 },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: 'rgba(150, 150, 150, 0.1)', borderBottomLeftRadius: 4 },
  inputBar: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, gap: 10 },
  input: { flex: 1, backgroundColor: 'rgba(150, 150, 150, 0.1)', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, color: 'inherit' },
  sendBtn: { backgroundColor: '#007AFF', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
});