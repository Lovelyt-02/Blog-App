import { Image } from 'expo-image';
import { Platform, StyleSheet, TextInput, ActivityIndicator, TouchableOpacity, Share, View } from 'react-native';
import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';

import { HelloWave } from '@/components/hello-wave';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/lib/auth';
import { IconSymbol } from '@/components/ui/icon-symbol';

export default function HomeScreen() {
  const { user } = useAuth();
  const [blogs, setBlogs] = useState<any[]>([]);
  const [friendUids, setFriendUids] = useState<string[]>([]);
  const [authorNames, setAuthorNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBlogs, setExpandedBlogs] = useState<Record<string, boolean>>({});
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [canExpand, setCanExpand] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const q = query(collection(db, "blogs"), orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const blogsArr = snapshot.docs.map(doc => ({
        id: doc.id, 
        ...doc.data()
      }));
      setBlogs(blogsArr);
      setLoading(false);
    }, (error) => {
      console.error("Firestore Feed Error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    // Fetch user's friends list to prioritize feed
    const unsubscribe = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setFriendUids(docSnap.data().friends || []);
      }
    });
    return () => unsubscribe();
  }, [user]);

  // Fetch missing author names from users collection
  useEffect(() => {
    const uidsToFetch = blogs
      .filter(blog => blog.authorId && !authorNames[blog.authorId])
      .map(blog => blog.authorId);
    
    // Ensure current user is also fetched for commenting
    if (user?.uid && !authorNames[user.uid]) {
      uidsToFetch.push(user.uid);
    }

    const uniqueUids = [...new Set(uidsToFetch)];

    uniqueUids.forEach(async (uid) => {
      try {
        const userDoc = await getDoc(doc(db, "users", uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.name) {
            setAuthorNames(prev => ({ ...prev, [uid]: userData.name }));
          }
        }
      } catch (err) {
        console.error("Error fetching author name:", err);
      }
    });
  }, [blogs]);

  const handleLike = async (blogId: string, likes: string[] = []) => {
    if (!user) return;
    const isLiked = likes.includes(user.uid);
    const blogRef = doc(db, "blogs", blogId);
    try {
      await updateDoc(blogRef, {
        likes: isLiked ? arrayRemove(user.uid) : arrayUnion(user.uid),
        likeCount: increment(isLiked ? -1 : 1)
      });
    } catch (err) {
      console.error("Like error:", err);
    }
  };

  const handleComment = async (blogId: string) => {
    const text = commentText[blogId];
    if (!user || !text?.trim()) return;

    const blogRef = doc(db, "blogs", blogId);
    const newComment = {
      text: text.trim(),
      userId: user.uid,
      userName: authorNames[user.uid] || user.email?.split('@')[0] || 'User',
      userEmail: user.email,
      createdAt: new Date().toISOString(),
    };

    try {
      await updateDoc(blogRef, {
        comments: arrayUnion(newComment)
      });
      setCommentText(prev => ({ ...prev, [blogId]: '' }));
    } catch (err) {
      console.error("Comment error:", err);
    }
  };

  const handleShare = async (blog: any) => {
    try {
      await Share.share({
        message: `${blog.title}\n\n${blog.content.substring(0, 100)}...`,
        url: blog.imageUrl,
      });
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const sortedBlogs = useMemo(() => {
    if (!user || blogs.length === 0) return blogs;

    // Filter blogs based on search query
    const queryLower = searchQuery.toLowerCase();
    const filteredBlogs = blogs.filter(blog => {
      if (!searchQuery) return true;
      const resolvedName = authorNames[blog.authorId] || blog.authorName || '';
      return (
        blog.title?.toLowerCase().includes(queryLower) ||
        blog.content?.toLowerCase().includes(queryLower) ||
        resolvedName.toLowerCase().includes(queryLower)
      );
    });

    // 1. Current user's latest post from the filtered list
    const myBlogs = filteredBlogs.filter(b => b.authorId === user.uid);
    const myLatest = myBlogs.slice(0, 1);

    // 2. Friends' blogs (shuffled)
    const friendsBlogs = filteredBlogs.filter(b =>
      friendUids.includes(b.authorId) &&
      (myLatest.length === 0 || b.id !== myLatest[0].id)
    );
    const shuffledFriends = [...friendsBlogs].sort(() => Math.random() - 0.5);

    // 3. Other users' blogs
    const others = filteredBlogs.filter(b =>
      b.authorId !== user.uid &&
      !friendUids.includes(b.authorId)
    );

    return [...myLatest, ...shuffledFriends, ...others];
  }, [blogs, friendUids, user, authorNames, searchQuery]);

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.reactLogo}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Hello, {user?.email?.split('@')[0]}!</ThemedText>
        <HelloWave />
      </ThemedView>

      <ThemedView style={styles.stepContainer}>
        <TextInput
          placeholder="Search blogs by title, content, or author..."
          placeholderTextColor="#888"
          style={styles.searchBar}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </ThemedView>

      <ThemedView style={styles.feedContainer}>
        <ThemedText type="subtitle" style={styles.feedTitle}>Your Feed</ThemedText>

        {loading ? (
          <ActivityIndicator size="large" color="#007AFF" />
        ) : (
          sortedBlogs.map((blog) => (
          <ThemedView key={blog.id} style={styles.blogCard}>
            {blog.imageUrl && (
              <Image source={{ uri: blog.imageUrl }} style={styles.blogImage} />
            )}
            <ThemedView style={styles.blogHeader}>
              <ThemedText type="defaultSemiBold" style={styles.blogTitle}>{blog.title}</ThemedText>
              <ThemedText style={styles.blogAuthor}>
                by {blog.authorName || authorNames[blog.authorId] || 'Unknown User'} 
                <ThemedText style={{fontSize: 10}}> ({blog.authorEmail})</ThemedText>
              </ThemedText>
            </ThemedView>
            <View>
              <ThemedText 
                numberOfLines={expandedBlogs[blog.id] ? undefined : 2} 
                style={styles.blogContent}
                onTextLayout={(e) => {
                  if (e.nativeEvent.lines.length > 2) setCanExpand(prev => ({...prev, [blog.id]: true}));
                }}
              >
                {blog.content}
              </ThemedText>
              {canExpand[blog.id] && !expandedBlogs[blog.id] && (
                <TouchableOpacity onPress={() => setExpandedBlogs(prev => ({...prev, [blog.id]: true}))}>
                  <ThemedText type="link">...more</ThemedText>
                </TouchableOpacity>
              )}
            </View>

            <ThemedView style={styles.interactionBar}>
              <TouchableOpacity style={styles.interactionButton} onPress={() => handleLike(blog.id, blog.likes)}>
                <IconSymbol 
                  name={blog.likes?.includes(user?.uid) ? "heart.fill" : "heart"} 
                  size={20} 
                  color={blog.likes?.includes(user?.uid) ? "#FF3B30" : "#888"} 
                />
                <ThemedText style={styles.interactionText}>{blog.likeCount || 0}</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity style={styles.interactionButton} onPress={() => setShowComments(prev => ({...prev, [blog.id]: !prev[blog.id]}))}>
                <IconSymbol name="bubble.right" size={20} color="#888" />
                <ThemedText style={styles.interactionText}>{blog.comments?.length || 0}</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity style={styles.interactionButton} onPress={() => handleShare(blog)}>
                <IconSymbol name="square.and.arrow.up" size={20} color="#888" />
              </TouchableOpacity>
            </ThemedView>

            {showComments[blog.id] && (
              <ThemedView style={styles.commentSection}>
                {blog.comments?.map((comment: any, index: number) => (
                  <ThemedView key={index} style={styles.commentItem}>
                    <ThemedText style={styles.commentUser}>{comment.userName} <ThemedText style={{fontSize: 9}}>({comment.userEmail})</ThemedText></ThemedText>
                    <ThemedText style={styles.commentText}>{comment.text}</ThemedText>
                  </ThemedView>
                ))}
                <ThemedView style={styles.commentInputContainer}>
                  <TextInput
                    placeholder="Add a comment..."
                    value={commentText[blog.id] || ''}
                    onChangeText={(txt) => setCommentText(prev => ({...prev, [blog.id]: txt}))}
                    style={styles.commentInput}
                    placeholderTextColor="#888"
                  />
                  <TouchableOpacity onPress={() => handleComment(blog.id)}>
                    <ThemedText type="link">Post</ThemedText>
                  </TouchableOpacity>
                </ThemedView>
              </ThemedView>
            )}
          </ThemedView>
          ))
        )}
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  searchBar: {
    backgroundColor: 'rgba(150, 150, 150, 0.1)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: 'inherit',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.2)',
  },
  feedContainer: {
    gap: 16,
    marginTop: 8,
  },
  feedTitle: {
    marginBottom: 4,
  },
  blogCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(150, 150, 150, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.1)',
    gap: 8,
  },
  blogImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 8,
  },
  blogHeader: {
    flexDirection: 'column',
  },
  blogTitle: {
    fontSize: 18,
  },
  blogAuthor: {
    fontSize: 12,
    opacity: 0.6,
  },
  blogContent: {
    opacity: 0.8,
    lineHeight: 20,
  },
  interactionBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(150, 150, 150, 0.1)',
    paddingTop: 12,
    marginTop: 4,
    gap: 20,
  },
  interactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  interactionText: {
    fontSize: 14,
    color: '#888',
  },
  commentSection: {
    marginTop: 10,
    gap: 8,
    padding: 10,
    backgroundColor: 'rgba(150, 150, 150, 0.05)',
    borderRadius: 12,
  },
  commentItem: {
    gap: 2,
  },
  commentUser: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  commentText: {
    fontSize: 14,
    opacity: 0.9,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  commentInput: {
    flex: 1,
    fontSize: 14,
    color: 'inherit',
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
});
