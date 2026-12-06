// Save as app/search/results.tsx
import { LodgeGrid } from "@/components/browser";
import { FilterBar } from "@/components/filter-bar";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { router, Stack } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { loadMore, useSearch } from "../../lib/search-store";

export default function ResultsScreen() {
  const { query, items, loading, error } = useSearch();

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable style={styles.header} onPress={() => router.back()}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={22} color="#111" />
        <Text style={styles.query} numberOfLines={1}>
          {query}
        </Text>
      </Pressable>

      <FilterBar />

      {/* Tapping a card opens /lodge/<id>, the same product page as everywhere else */}
      <LodgeGrid
        lodges={items}
        bottomOffset={40}
        onEndReached={loadMore}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.message} />
          ) : error ? (
            <Pressable onPress={loadMore}>
              <Text style={styles.message}>Could not load. Tap to retry.</Text>
            </Pressable>
          ) : (
            <Text style={styles.message}>No lodges found.</Text>
          )
        }
        ListFooterComponent={
          items.length > 0 ? (
            <View>
              {loading && <ActivityIndicator style={styles.message} />}
              {error && (
                <Pressable onPress={loadMore}>
                  <Text style={styles.message}>
                    Could not load. Tap to retry.
                  </Text>
                </Pressable>
              )}
            </View>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  query: {
    flex: 1,
    fontSize: 16,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  message: {
    textAlign: "center",
    padding: 24,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
});
