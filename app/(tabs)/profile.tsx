import { StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView, ActivityIndicator, Image as RNImage, View } from 'react-native';
import React, { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp, orderBy, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { auth, db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Platform } from "react-native";
import { router } from 'expo-router';

// Replace these with your actual Cloudinary credentials
const CLOUDINARY_CLOUD_NAME = "dgleiebfd";
const CLOUDINARY_UPLOAD_PRESET = "My_App";

export default function ProfileScreen() {
  const { user } = useAuth();
  const [blogTitle, setBlogTitle] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [myBlogs, setMyBlogs] = useState<any[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  
  // Profile details state
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [profession, setProfession] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Fetch profile details
  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setName(data.name || '');
        setAddress(data.address || '');
        setProfession(data.profession || '');
      }
    };
    fetchProfile();
  }, [user]);

  const handleUpdateProfile = async () => {
    if (!user) return;
    setIsUpdatingProfile(true);
    try {
      await setDoc(doc(db, "users", user.uid), {
        name,
        address,
        profession,
      }, { merge: true });
      Alert.alert("Success", "Profile updated successfully!");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

useEffect(() => {
  if (!user?.uid) return; // 🔥 stronger check

  const q = query(
    collection(db, "blogs"),
    where("authorId", "==", user.uid),
    orderBy("createdAt", "desc")
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const blogsArr = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setMyBlogs(blogsArr);
  }, (error) => {
    console.log("Firestore Feed Error:", error);
  });

  return () => unsubscribe();
}, [user?.uid]);

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          style: "destructive", 
          onPress: async () => {
            try {
              await signOut(auth);
            } catch (error) {
              console.error("Error signing out: ", error);
            }
          } 
        }
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">My Profile</ThemedText>
      <ThemedText style={styles.email}>{user?.email}</ThemedText>

      <TouchableOpacity 
        style={styles.createShortcut} 
        onPress={() => router.push('/post')}
      >
        <IconSymbol name="plus" size={24} color="white" />
        <ThemedText style={{ color: 'white', fontWeight: 'bold' }}>Create New Post</ThemedText>
      </TouchableOpacity>

      <ThemedView style={styles.postSection}>
        <ThemedText type="subtitle">Profile Details</ThemedText>
        <TextInput
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholderTextColor="#888"
        />
        <TextInput
          placeholder="Address"
          value={address}
          onChangeText={setAddress}
          style={styles.input}
          placeholderTextColor="#888"
        />
        <TextInput
          placeholder="Working Profession"
          value={profession}
          onChangeText={setProfession}
          style={styles.input}
          placeholderTextColor="#888"
        />
        <TouchableOpacity 
          style={[styles.postButton, isUpdatingProfile && { opacity: 0.7 }]} 
          onPress={handleUpdateProfile}
          disabled={isUpdatingProfile}
        >
          <ThemedText style={styles.postButtonText}>
            {isUpdatingProfile ? "Updating..." : "Update Profile"}
          </ThemedText>
        </TouchableOpacity>
      </ThemedView>

      <ThemedView style={styles.myPostsSection}>
        <ThemedText type="subtitle">My Posts ({myBlogs.length})</ThemedText>
        {myBlogs.map((blog) => (
          <ThemedView key={blog.id} style={styles.miniCard}>
            <ThemedText type="defaultSemiBold" style={{ flex: 1 }}>{blog.title}</ThemedText>
            <TouchableOpacity onPress={() => router.push({ pathname: '/post', params: { editId: blog.id } })}>
              <IconSymbol name="pencil" size={20} color="#007AFF"/>
            </TouchableOpacity>
          </ThemedView>
        ))}
      </ThemedView>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <ThemedText style={styles.logoutText}>Logout</ThemedText>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
  },
  email: {
    marginTop: 10,
    marginBottom: 30,
    fontSize: 16,
    opacity: 0.7,
  },
  postSection: {
    width: '100%',
    gap: 12,
    marginBottom: 40,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.3)',
    borderRadius: 8,
    padding: 12,
    color: 'inherit',
  },
  createShortcut: {
    flexDirection: 'row',
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 12,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  myPostsSection: {
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  miniCard: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(150, 150, 150, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.2)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  postButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  postButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  logoutText: {
    color: 'white',
    fontWeight: 'bold',
  },
});