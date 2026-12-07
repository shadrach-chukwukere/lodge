import { FilterBar } from "@/components/filter-bar";
import type { Filters } from "@/lib/filters";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const KEY = "search-history";
const SUGGESTIONS = ["Lodges in Owerri", "Umuchima", "Eziobodo", "Ihiagwa"];

export default function SearchScreen() {
  const [text, setText] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>({});

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((value) => value && setHistory(JSON.parse(value)))
      .catch(() => {});
  }, []);

  const save = (next: string[]) => {
    setHistory(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };

  const search = (value: string) => {
    const query = value.trim();
    if (!query) return;

    setText(query);
    save([query, ...history.filter((item) => item !== query)].slice(0, 10));
    router.push({
      pathname: "/search/results",
      params: {
        q: query,
        filters: JSON.stringify(filters),
      },
    });
  };

  const typed = text.trim().toLowerCase();
  const suggestions = SUGGESTIONS.filter((item) =>
    item.toLowerCase().includes(typed),
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.bar}>
        <Pressable
          style={styles.back}
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Back"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={22} color="#111" />
        </Pressable>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => search(text)}
          placeholder="Search lodges or areas"
          placeholderTextColor="#999"
          returnKeyType="search"
          autoFocus
        />
        <Pressable onPress={() => search(text)} hitSlop={10}>
          <Text style={styles.action}>Search</Text>
        </Pressable>
      </View>

      <FilterBar value={filters} onChange={setFilters} />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {!typed && history.length > 0 && (
          <>
            <View style={styles.headingRow}>
              <Text style={styles.heading}>Recent</Text>
              <Pressable onPress={() => save([])} hitSlop={10}>
                <Text style={styles.muted}>Clear all</Text>
              </Pressable>
            </View>
            {history.map((item) => (
              <View key={item} style={styles.row}>
                <Pressable style={styles.grow} onPress={() => search(item)}>
                  <Text style={styles.item}>{item}</Text>
                </Pressable>
                <Pressable
                  onPress={() => save(history.filter((h) => h !== item))}
                  hitSlop={10}
                >
                  <Text style={styles.muted}>✕</Text>
                </Pressable>
              </View>
            ))}
          </>
        )}

        {suggestions.length > 0 && (
          <>
            <Text style={styles.heading}>Suggested</Text>
            {suggestions.map((item) => (
              <Pressable
                key={item}
                style={styles.row}
                onPress={() => search(item)}
              >
                <Text style={styles.item}>{item}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF" },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  back: { width: 32, height: 32, justifyContent: "center" },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    paddingHorizontal: 16,
    backgroundColor: "#F2F2F2",
    color: "#111",
    fontFamily: "SpaceGroteskRegular",
  },
  action: { color: "#111", fontFamily: "SpaceGroteskBold" },
  list: { paddingHorizontal: 18, paddingBottom: 30 },
  headingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heading: {
    marginTop: 18,
    marginBottom: 6,
    color: "#111",
    fontSize: 15,
    fontFamily: "SpaceGroteskBold",
  },
  row: { flexDirection: "row", alignItems: "center", minHeight: 46 },
  grow: { flex: 1, paddingVertical: 12 },
  item: { color: "#222", fontFamily: "SpaceGroteskRegular" },
  muted: { color: "#888", fontFamily: "SpaceGroteskMedium" },
});
