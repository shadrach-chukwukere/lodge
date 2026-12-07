import { LodgeGrid } from "@/components/browser";
import { FilterBar } from "@/components/filter-bar";
import {
  flattenLodges,
  useLodgeFeed,
  useSaveToggle,
  useSavedIds,
} from "@/hooks/use-lodges";
import type { Filters } from "@/lib/filters";
import type { LodgeCondition } from "@/lib/types";
import type { LodgeFilters } from "@/lib/lodges";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CONDITIONS: LodgeCondition[] = ["New", "Old", "Renovated"];

function isCondition(value?: string): value is LodgeCondition {
  return !!value && CONDITIONS.includes(value as LodgeCondition);
}

function parseFilters(raw?: string): Filters {
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const filters: Filters = {};

    if (typeof parsed.price === "string") filters.price = parsed.price;
    if (typeof parsed.area === "string") filters.area = parsed.area;
    if (typeof parsed.condition === "string") {
      filters.condition = parsed.condition;
    }

    return filters;
  } catch {
    return {};
  }
}

export default function ResultsScreen() {
  const params = useLocalSearchParams<{ q?: string; filters?: string }>();
  const query = (params.q ?? "").trim();

  const [filters, setFilters] = useState<Filters>(() =>
    parseFilters(params.filters),
  );

  const lodgeFilters: LodgeFilters = useMemo(
    () => ({
      query: query || undefined,
      area: filters.area,
      price: filters.price,
      condition: isCondition(filters.condition) ? filters.condition : undefined,
    }),
    [query, filters.area, filters.price, filters.condition],
  );

  const feed = useLodgeFeed(lodgeFilters);
  const lodges = flattenLodges(feed.data);
  const saved = useSavedIds();
  const toggleSave = useSaveToggle();

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable style={styles.header} onPress={() => router.back()}>
        <HugeiconsIcon icon={ArrowLeft01Icon} size={22} color="#111" />
        <View style={styles.headerText}>
          <Text style={styles.query} numberOfLines={1}>
            {query || "All lodges"}
          </Text>
          <Text style={styles.count}>
            {feed.isLoading
              ? "Searching..."
              : `${lodges.length}${feed.hasNextPage ? "+" : ""} ${
                  lodges.length === 1 ? "property" : "properties"
                }`}
          </Text>
        </View>
      </Pressable>

      <FilterBar value={filters} onChange={setFilters} />

      <LodgeGrid
        lodges={lodges}
        bottomOffset={40}
        isSaved={(id) => saved.data?.has(id) ?? false}
        onToggleSave={(lodge) =>
          toggleSave.mutate({
            lodgeId: lodge.id,
            saved: !(saved.data?.has(lodge.id) ?? false),
          })
        }
        refreshing={feed.isRefetching && !feed.isFetchingNextPage}
        onRefresh={() => void feed.refetch()}
        onEndReached={() => {
          if (feed.hasNextPage && !feed.isFetchingNextPage) {
            void feed.fetchNextPage();
          }
        }}
        ListEmptyComponent={
          feed.isLoading ? (
            <ActivityIndicator style={styles.message} />
          ) : feed.isError ? (
            <Pressable onPress={() => void feed.refetch()}>
              <Text style={styles.message}>
                Could not load. Tap to retry.
              </Text>
            </Pressable>
          ) : (
            <View style={styles.messageWrap}>
              <Text style={styles.emptyTitle}>No lodges found</Text>
              <Text style={styles.message}>
                Try a different area, price range or condition.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <ActivityIndicator style={styles.message} />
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
  headerText: { flex: 1, gap: 1 },
  query: {
    fontSize: 16,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
  count: {
    fontSize: 12,
    color: "#888",
    fontFamily: "SpaceGroteskRegular",
  },
  message: {
    textAlign: "center",
    padding: 24,
    color: "#777",
    fontFamily: "SpaceGroteskMedium",
  },
  messageWrap: {
    alignItems: "center",
    paddingVertical: 60,
    paddingHorizontal: 32,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
  },
});
