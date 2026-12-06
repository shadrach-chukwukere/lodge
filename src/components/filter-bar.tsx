import { FILTER_OPTIONS, type Filters } from "@/lib/filters";
import { setFilters, useSearch } from "@/lib/search-store";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  value?: Filters;
  onChange?: (filters: Filters) => void;
};

export function FilterBar({ value: custom, onChange }: Props) {
  const search = useSearch();
  const filters = custom ?? search.filters; // Saved passes its own
  const update = onChange ?? setFilters;
  const [openKey, setOpenKey] = useState<keyof Filters | null>(null);
  const insets = useSafeAreaInsets();
  const open = FILTER_OPTIONS.find((f) => f.key === openKey);
  const hasFilters = Object.values(filters).some(Boolean);

  const choose = (key: keyof Filters, value?: string) => {
    update({ ...filters, [key]: value });
    setOpenKey(null);
  };

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.bar}
      >
        {FILTER_OPTIONS.map((filter) => {
          const value = filters[filter.key];
          return (
            <Pressable
              key={filter.key}
              style={[styles.pill, !!value && styles.pillActive]}
              onPress={() => setOpenKey(filter.key)}
            >
              <Text style={[styles.pillText, !!value && styles.white]}>
                {value ?? filter.label} ▾
              </Text>
            </Pressable>
          );
        })}
        {hasFilters && (
          <Pressable style={styles.clear} onPress={() => update({})}>
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}
      </ScrollView>

      <Modal
        visible={!!open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpenKey(null)}
      >
        <View style={styles.modal}>
          <Pressable style={styles.backdrop} onPress={() => setOpenKey(null)} />
          {open && (
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
              <Text style={styles.title}>{open.label}</Text>
              {["Any", ...open.options].map((option) => {
                const selected = (filters[open.key] ?? "Any") === option;
                return (
                  <Pressable
                    key={option}
                    style={styles.option}
                    onPress={() =>
                      choose(open.key, option === "Any" ? undefined : option)
                    }
                  >
                    <Text style={[styles.optionText, selected && styles.bold]}>
                      {option}
                    </Text>
                    {selected && <Text style={styles.bold}>✓</Text>}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  pill: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  pillActive: { backgroundColor: "#111" },
  pillText: { color: "#222", fontSize: 13, fontFamily: "SpaceGroteskMedium" },
  white: { color: "#FFF" },
  clear: { justifyContent: "center", paddingHorizontal: 6 },
  clearText: { color: "#E5484D", fontFamily: "SpaceGroteskMedium" },
  modal: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  backdrop: { flex: 1 },
  sheet: {
    padding: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "#FFF",
  },
  title: {
    fontSize: 17,
    color: "#111",
    marginBottom: 6,
    fontFamily: "SpaceGroteskBold",
  },
  option: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 48,
  },
  optionText: {
    color: "#222",
    fontSize: 14,
    fontFamily: "SpaceGroteskRegular",
  },
  bold: { color: "#111", fontFamily: "SpaceGroteskBold" },
});
