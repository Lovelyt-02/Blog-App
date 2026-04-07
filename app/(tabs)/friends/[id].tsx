import React, { useEffect, useState } from 'react';
import { StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Image } from 'expo-image';
import { db } from '@/lib/firebase';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function UserDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [userBlogs, setUserBlogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      try {
        // Fetch User Info
        const userSnap = await getDoc(doc(db, "users", id));
        if (userSnap.exists()) {
          setProfile(userSnap.data());
        }

        // Fetch User Blogs
        const q = query(
          collection(db, "blogs"),
          where("authorId", "==", id),
          orderBy("createdAt", "desc")
        );
        const blogSnaps = await getDocs(q);
        const blogsArr = blogSnaps.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setUserBlogs(blogsArr);
      } catch (error) {
        console.error("Error fetching user details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </ThemedView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
        <IconSymbol name="chevron.right" size={24} color="#007AFF" style={{ transform: [{ rotate: '180deg' }] }} />
        <ThemedText type="link">Back</ThemedText>
      </TouchableOpacity>

      <ThemedView style={styles.profileHeader}>
        <View style={styles.avatarPlaceholder}>
          <ThemedText style={styles.avatarText}>
            {(profile?.name || profile?.email || '?')[0].toUpperCase()}
          </ThemedText>
        </View>
        <ThemedText type="title">{profile?.name || 'Unknown User'}</ThemedText>
        <ThemedText style={styles.email}>{profile?.email}</ThemedText>
        
        <ThemedView style={styles.infoRow}>
          {profile?.profession && (
            <ThemedView style={styles.badge}>
              <ThemedText style={styles.badgeText}>{profile.profession}</ThemedText>
            </ThemedView>
          )}
          {profile?.address && (
            <ThemedText style={styles.address}>📍 {profile.address}</ThemedText>
          )}
        </ThemedView>
      </ThemedView>

      <ThemedView style={styles.blogsSection}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>Posts ({userBlogs.length})</ThemedText>
        {userBlogs.length === 0 ? (
          <ThemedText style={styles.emptyText}>This user hasn't posted anything yet.</ThemedText>
        ) : (
          userBlogs.map((blog) => (
            <ThemedView key={blog.id} style={styles.blogCard}>
              {blog.imageUrl && (
                <Image source={{ uri: blog.imageUrl }} style={styles.blogImage} />
              )}
              <ThemedText type="defaultSemiBold" style={styles.blogTitle}>{blog.title}</ThemedText>
              <ThemedText numberOfLines={3} style={styles.blogContent}>{blog.content}</ThemedText>
            </ThemedView>
          ))
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { padding: 20, paddingTop: 60 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 4 },
  profileHeader: {
    alignItems: 'center',
    padding: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(150, 150, 150, 0.05)',
    marginBottom: 30,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: { color: 'white', fontSize: 32, fontWeight: 'bold' },
  email: { opacity: 0.6, marginTop: 4 },
  infoRow: { flexDirection: 'row', gap: 10, marginTop: 15, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  badge: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },
  address: { fontSize: 13, opacity: 0.7 },
  blogsSection: { gap: 16 },
  sectionTitle: { marginBottom: 8 },
  blogCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(150, 150, 150, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.1)',
  },
  blogImage: { width: '100%', height: 150, borderRadius: 12, marginBottom: 12 },
  blogTitle: { fontSize: 18, marginBottom: 8 },
  blogContent: { opacity: 0.8, lineHeight: 20 },
  emptyText: { opacity: 0.5, fontStyle: 'italic', textAlign: 'center', marginTop: 20 },
});