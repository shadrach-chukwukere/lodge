import { FilterBar } from "@/components/filter-bar";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { loadMore, useSearch } from "../lib/search-store";

const GAP = 2;

export default function ResultsScreen() {
  const { query, items, loading, error } = useSearch();
  const { width } = useWindowDimensions();
  const tile = (width - GAP * 2) / 3;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Pressable style={styles.header} onPress={() => router.back()}>
        <Text style={styles.back}>‹</Text>
        <Text style={styles.query} numberOfLines={1}>
          {query}
        </Text>
      </Pressable>

      <FilterBar />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={3}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ gap: GAP, paddingBottom: 30 }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        renderItem={({ item, index }) => (
          <Pressable
            style={{ width: tile, height: tile * 1.4 }}
            onPress={() =>
              router.push({
                pathname: "/search/viewer",
                params: { index: String(index) },
              })
            }
          >
            <Image
              source={
                item.media.type === "image" ? item.media.urls[0] : undefined
              }
              style={styles.image}
              contentFit="cover"
              transition={150}
            />
            {item.media.type === "video" && <Text style={styles.badge}>▶</Text>}
            <Text style={styles.price} numberOfLines={1}>
              {item.price}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          !loading && !error ? (
            <Text style={styles.message}>No lodges found.</Text>
          ) : undefined
        }
        ListFooterComponent={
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
        }
      />
    </SafeAreaView>
  );
}

const shadow = { textShadowColor: "rgba(0,0,0,0.8)", textShadowRadius: 4 };

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  back: { fontSize: 32, color: "#111" },
  query: {
    flex: 1,
    fontSize: 16,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  image: { width: "100%", height: "100%", backgroundColor: "#222" },
  badge: { position: "absolute", top: 6, right: 8, color: "#FFF", ...shadow },
  price: {
    position: "absolute",
    left: 6,
    right: 6,
    bottom: 6,
    color: "#FFF",
    fontSize: 11,
    fontFamily: "SpaceGroteskBold",
    ...shadow,
  },
  message: { textAlign: "center", padding: 24, color: "#777" },
});
