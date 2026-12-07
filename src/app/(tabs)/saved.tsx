import { LodgeGrid } from "@/components/browser";
import { useSaveToggle, useSavedLodges } from "@/hooks/use-lodges";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SavedScreen() {
  const saved = useSavedLodges();
  const toggleSave = useSaveToggle();
  const insets = useSafeAreaInsets();
  const lodges = saved.data ?? [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.title}>Saved</Text>
        {lodges.length > 0 ? (
          <Text style={styles.count}>{lodges.length}</Text>
        ) : null}
      </View>

      {saved.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : saved.isError ? (
        <Pressable style={styles.center} onPress={() => void saved.refetch()}>
          <Text style={styles.message}>
            Could not load your saved properties. Tap to retry.
          </Text>
        </Pressable>
      ) : (
        <LodgeGrid
          lodges={lodges}
          bottomOffset={110}
          isSaved={() => true}
          onToggleSave={(lodge) =>
            toggleSave.mutate({ lodgeId: lodge.id, saved: false })
          }
          refreshing={saved.isRefetching}
          onRefresh={() => void saved.refetch()}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>Nothing saved yet</Text>
              <Text style={styles.message}>
                Tap the bookmark on a property to keep it here for later.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  title: {
    fontSize: 24,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  count: {
    fontSize: 13,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
});
