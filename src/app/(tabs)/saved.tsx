// Save as app/(tabs)/saved.tsx (or wherever your saved route lives)

import { Lodge, LodgeGrid } from "@/components/browser";
import {
  reloadSaved,
  toggleSaved, // assumed name: rename to whatever your saved-store exports
  useSaved,
} from "@/lib/saved-store";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LODGES: Lodge[] = [
  {
    id: "1",
    name: "Palm View Lodge",
    location: "Yaba, Lagos",
    price: "₦350,000/year",
    shortNote: "Self-contain, 5 minutes from campus.",
    description:
      "Tiled room with private bathroom and kitchen, borehole water, fenced compound and a prepaid meter.",
    media: {
      type: "image",
      urls: [
        "https://picsum.photos/id/1018/800/1400",
        "https://picsum.photos/id/1025/800/1400",
      ],
    },
    agent: {
      name: "Ada",
      avatar: "https://i.pravatar.cc/100",
      whatsapp: "2348012345678",
    },
    likes: 24,
  },
  {
    id: "2",
    name: "Green Court",
    location: "Akoka, Lagos",
    price: "₦500,000/year",
    shortNote: "Spacious mini flat with steady water.",
    description:
      "One bedroom and parlour, wardrobe, parking space and security at night.",
    media: {
      type: "video",
      url: "https://www.pexels.com/download/video/40467236/",
    },
    agent: {
      name: "Tunde",
      avatar: "https://i.pravatar.cc/101",
      whatsapp: "2348012345678",
    },
    likes: 57,
  },
];

export default function SavedScreen() {
  const { items, ready } = useSaved();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      // short minimum so the refresh animation is visible
      await Promise.all([
        reloadSaved(),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <Text style={styles.title}>Saved</Text>

      {!ready ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <LodgeGrid
          lodges={items as Lodge[]}
          bottomOffset={110}
          // Everything on this screen is saved; tapping the icon unsaves it
          isSaved={() => true}
          onToggleSave={(lodge) => toggleSaved(lodge)}
          refreshing={refreshing}
          onRefresh={refresh}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.empty}>No saved items</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },
  title: {
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 24,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  empty: { fontSize: 15, color: "#777", fontFamily: "SpaceGroteskMedium" },
});
