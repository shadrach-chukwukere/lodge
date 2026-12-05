import { LodgeFeed } from "@/components/browser";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { loadMore, useSearch } from "../lib/search-store";

export default function ViewerScreen() {
  const { index } = useLocalSearchParams<{ index: string }>();
  const { items } = useSearch();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <LodgeFeed
        lodges={items}
        initialIndex={Number(index) || 0}
        bottomOffset={insets.bottom + 20}
        onEndReached={loadMore}
      />
      <Pressable
        style={[styles.back, { top: insets.top + 8 }]}
        onPress={() => router.back()}
        accessibilityLabel="Back"
      >
        <Text style={styles.arrow}>‹</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000" },
  back: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  arrow: { color: "#FFF", fontSize: 28, lineHeight: 32 },
});
