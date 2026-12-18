import { LodgeGrid } from "@/components/browser";
import { ScreenContainer } from "@/components/containers";
import { HomeHeader } from "@/components/top-bar";
import {
  flattenLodges,
  useLodgeFeed,
  useSaveToggle,
  useSavedIds,
} from "@/hooks/use-lodges";
import { useUnreadCount } from "@/hooks/use-notifications";
import { useAuth } from "@/lib/auth";
import { firstName } from "@/lib/format";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function Index() {
  const { profile } = useAuth();
  const feed = useLodgeFeed({});
  const lodges = flattenLodges(feed.data);
  const saved = useSavedIds();
  const toggleSave = useSaveToggle();
  const unread = useUnreadCount();

  const isSaved = (id: string) => saved.data?.has(id) ?? false;

  return (
    <ScreenContainer
      backgroundColor="#FFFFFF"
      scrollEnabled={true}
      edges={["left", "right"]}
      keyboardAvoiding={false}
      contentContainerStyle={styles.content}
      refreshing={feed.isRefetching && !feed.isFetchingNextPage}
      onRefresh={() => void feed.refetch()}
    >
      {!feed.isLoading && <ObserveInteractiveMarker />}
      <HomeHeader
        firstName={firstName(profile?.full_name)}
        avatar={profile?.avatar_url ?? undefined}
        unreadCount={unread.data ?? 0}
        onPressAvatar={() => router.push("/profile")}
      />
      <View style={styles.feed}>
        <LodgeGrid
          lodges={lodges}
          bottomOffset={120}
          topOffset={10}
          isSaved={isSaved}
          onToggleSave={(lodge) =>
            toggleSave.mutate({
              lodgeId: lodge.id,
              saved: !isSaved(lodge.id),
            })
          }
          onEndReached={() => {
            if (feed.hasNextPage && !feed.isFetchingNextPage) {
              void feed.fetchNextPage();
            }
          }}
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <ActivityIndicator style={styles.footer} />
            ) : undefined
          }
          ListEmptyComponent={
            feed.isLoading ? (
              <ActivityIndicator style={styles.empty} />
            ) : feed.isError ? (
              <Pressable
                style={styles.empty}
                onPress={() => void feed.refetch()}
              >
                <Text style={styles.emptyText}>
                  Could not load properties. Tap to retry.
                </Text>
              </Pressable>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No properties yet</Text>
                <Text style={styles.emptyText}>
                  New lodges will appear here the moment agents publish them.
                </Text>
              </View>
            )
          }
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, backgroundColor: "#FFFFFF" },
  feed: { flex: 1 },
  footer: { paddingVertical: 20 },
  empty: { paddingVertical: 80, paddingHorizontal: 24, alignItems: "center" },
  emptyTitle: {
    fontSize: 17,
    color: "#111",
    fontFamily: "SpaceGroteskBold",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: "#777",
    fontFamily: "SpaceGroteskRegular",
  },
});
