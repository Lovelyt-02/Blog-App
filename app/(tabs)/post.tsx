import { StyleSheet, TouchableOpacity, Alert, TextInput, ScrollView, ActivityIndicator, Image as RNImage, View, Platform } from 'react-native';
import React, { useState, useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import * as ImagePicker from 'expo-image-picker';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Linking } from "react-native";
const CLOUDINARY_CLOUD_NAME = "dgleiebfd";
const CLOUDINARY_UPLOAD_PRESET = "My_App";

export default function PostScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { editId } = useLocalSearchParams<{ editId: string }>();
  const [isPaid, setIsPaid] = useState(false);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [authorName, setAuthorName] = useState('');

  // Fetch user profile name and blog details if editing
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Get user name for the blog document
      const userSnap = await getDoc(doc(db, "users", user.uid));
      if (userSnap.exists()) setAuthorName(userSnap.data().name || '');

      // If we are editing, fetch the blog data
      if (editId) {
        const blogSnap = await getDoc(doc(db, "blogs", editId));
        if (blogSnap.exists()) {
          const data = blogSnap.data();
          setBlogTitle(data.title);
          setBlogContent(data.content);
          setImage(data.imageUrl);
        }
      } else {
        // Clear form if switching from edit to new post
        setBlogTitle('');
        setBlogContent('');
        setImage(null);
      }
    };
    fetchData();
  }, [user, editId]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (!result.canceled) setImage(result.assets[0].uri);
  };

  const handlePostBlog = async () => {
    if (!blogTitle || !blogContent) {
      Alert.alert("Error", "Please fill in both title and content.");
      return;
    }
    if (!user) return;

    setIsPosting(true);
    try {
      let imageUrl = image || '';

      if (image && !image.startsWith("http")) {
        const data = new FormData();
        if (Platform.OS === "web") {
          const response = await fetch(image);
          const blob = await response.blob();
          data.append("file", blob);
        } else {
          data.append("file", { uri: image, type: "image/jpeg", name: "upload.jpg" } as any);
        }
        data.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
          method: "POST",
          body: data,
        });
        const result = await response.json();
        imageUrl = result.secure_url;
      }

      const blogData = {
        title: blogTitle,
        content: blogContent,
        imageUrl: imageUrl,
        authorId: user.uid,
        authorEmail: user.email,
        authorName: authorName,
      };

      if (editId) {
        await updateDoc(doc(db, "blogs", editId), { ...blogData, updatedAt: serverTimestamp() });
        Alert.alert("Success", "Blog updated!");
      } else {
        await addDoc(collection(db, "blogs"), { ...blogData, createdAt: serverTimestamp() });
        Alert.alert("Success", "Blog posted!");
      }

      setBlogTitle('');
      setBlogContent('');
      setImage(null);
      router.push('/(tabs)/profile');
    } catch (error: any) {
      Alert.alert("Error", error.message);
    } finally {
      setIsPosting(false);
    }
  };
  const handlePayment = async () => {
    try {
      if (!user) {
        Alert.alert("Error", "You must be logged in to pay.");
        return;
      }
      const paymentUrl = `http://192.168.1.19:5500/backend/payment.html?userId=${user.uid}`;

      Linking.openURL(paymentUrl);

    } catch (error) {
      Alert.alert("Error", "Payment failed");
    }
  };
  useEffect(() => {
    if (!user) return;

    // Use onSnapshot for real-time updates when the backend verifies the payment
    const unsubscribe = onSnapshot(doc(db, "payments", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setIsPaid(docSnap.data().paid);
      }
    });

    return () => unsubscribe();
  }, [user]);
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">{editId ? "Edit Post" : "Create a Post"}</ThemedText>

      <ThemedView style={styles.form}>
        {image && <RNImage source={{ uri: image }} style={styles.previewImage} />}

        <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
          <ThemedText style={styles.imagePickerText}>
            {image ? 'Change Cover Image' : 'Add Cover Image'}
          </ThemedText>
        </TouchableOpacity>

        <TextInput
          placeholder="Blog Title"
          value={blogTitle}
          onChangeText={setBlogTitle}
          style={styles.input}
          placeholderTextColor="#888"
        />
        <TextInput
          placeholder="What's on your mind?"
          value={blogContent}
          onChangeText={setBlogContent}
          multiline
          style={[styles.input, styles.textArea]}
          placeholderTextColor="#888"
        />
        <TouchableOpacity
          style={[styles.postButton, isPosting && { opacity: 0.7 }]}
          onPress={handlePostBlog}
          disabled={isPosting}
        >
          <ThemedText style={styles.postButtonText}>
            {isPosting ? "Processing..." : (editId ? "Update Blog" : "Post Blog")}
          </ThemedText>
        </TouchableOpacity>

        {editId && (
          <TouchableOpacity style={{ marginTop: 15 }} onPress={() => router.back()}>
            <ThemedText type="link" style={{ textAlign: 'center' }}>Cancel Editing</ThemedText>
          </TouchableOpacity>
        )}
      </ThemedView>
      <View style={styles.paymentContainer}>
        <TouchableOpacity
          style={[
            styles.payButton,
            isPaid && { backgroundColor: "gray" }
          ]}
          onPress={isPaid ? null : handlePayment}
          disabled={isPaid}
        >
          <ThemedText style={styles.payButtonText}>
            {isPaid ? "Paid ✅" : "Pay ₹500"}
          </ThemedText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 60, alignItems: 'center' },
  form: { width: '100%', gap: 15, marginTop: 30 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(150, 150, 150, 0.3)',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    color: 'inherit',
  },
  textArea: { height: 150, textAlignVertical: 'top' },
  previewImage: { width: '100%', height: 200, borderRadius: 12 },
  imagePickerButton: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
  },
  imagePickerText: { color: '#007AFF', fontWeight: 'bold' },
  postButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  postButtonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  paymentContainer: {
    marginTop: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  payButton: {
    backgroundColor: "#28a745",
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: 30,
    elevation: 3,
  },

  payButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});