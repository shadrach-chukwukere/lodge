import MediaPicker from "@/components/media-picker";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import TextArea from "@/components/ui/textarea";
import { useHaptics } from "@/hooks/use-haptics";
import {
  useDeleteLodge,
  useSaveLodge,
} from "@/hooks/use-lodges";
import type { SelectedMedia } from "@/hooks/use-media-picker";
import { getErrorMessage } from "@/lib/errors";
import { digitsOnly, formatPrice } from "@/lib/format";
import type { Lodge, LodgeCondition, LodgeMedia } from "@/lib/types";
import { Cancel01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

const CONDITIONS: LodgeCondition[] = ["New", "Old", "Renovated"];
const MAX_MEDIA = 5;

type Props = {
  lodge: Lodge | null;
  userId: string;
  onDone: () => void;
};

export default function PropertySheet({ lodge, userId, onDone }: Props) {
  const haptics = useHaptics();
  const saveMutation = useSaveLodge();
  const deleteMutation = useDeleteLodge();

  const [name, setName] = useState(lodge?.name ?? "");
  const [area, setArea] = useState(lodge?.area ?? "");
  const [location, setLocation] = useState(lodge?.location ?? "");
  const [price, setPrice] = useState(
    lodge ? String(lodge.priceAmount) : "",
  );
  const [condition, setCondition] = useState<LodgeCondition>(
    lodge?.condition ?? "New",
  );
  const [shortNote, setShortNote] = useState(lodge?.shortNote ?? "");
  const [description, setDescription] = useState(lodge?.description ?? "");
  const [isPublished, setIsPublished] = useState(lodge?.isPublished ?? true);

  const [existingMedia, setExistingMedia] = useState<LodgeMedia[]>(
    lodge?.media ?? [],
  );
  const [removedMedia, setRemovedMedia] = useState<LodgeMedia[]>([]);
  const [newFiles, setNewFiles] = useState<SelectedMedia[]>([]);

  const priceAmount = Number(price) || 0;
  const totalMedia = existingMedia.length + newFiles.length;
  const busy = saveMutation.isPending || deleteMutation.isPending;

  const removeExisting = (media: LodgeMedia) => {
    setExistingMedia((items) => items.filter((item) => item.id !== media.id));
    setRemovedMedia((items) => [...items, media]);
  };

  const save = () => {
    if (!name.trim()) {
      Alert.alert("Add a name", "Give the property a short, clear name.");
      return;
    }
    if (!area.trim() || !location.trim()) {
      Alert.alert("Add the location", "Enter the area and full address.");
      return;
    }
    if (priceAmount <= 0) {
      Alert.alert("Add a price", "Enter the yearly rent as a number.");
      return;
    }
    if (totalMedia === 0) {
      Alert.alert(
        "Add at least one photo",
        "Listings with photos get far more views.",
      );
      return;
    }

    saveMutation.mutate(
      {
        userId,
        lodgeId: lodge?.id ?? undefined,
        values: {
          name,
          area,
          location,
          priceAmount,
          condition,
          shortNote,
          description,
          isPublished,
        },
        newFiles,
        removedMedia,
      },
      {
        onSuccess: async () => {
          await haptics.success();
          onDone();
        },
        onError: (error) => {
          Alert.alert("Could not save property", getErrorMessage(error));
        },
      },
    );
  };

  const confirmDelete = () => {
    if (!lodge) return;

    Alert.alert(
      "Delete property",
      `Remove "${lodge.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteMutation.mutate(lodge, {
              onSuccess: async () => {
                await haptics.success();
                onDone();
              },
              onError: (error) =>
                Alert.alert("Could not delete", getErrorMessage(error)),
            }),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            {lodge ? "Edit property" : "New property"}
          </Text>
          <Text style={styles.subtitle}>
            {lodge
              ? "Update the details and save your changes."
              : "Add photos, a price and the exact location."}
          </Text>
        </View>
        <Pressable
          onPress={onDone}
          style={styles.close}
          hitSlop={8}
          accessibilityLabel="Close"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={20} color="#111" />
        </Pressable>
      </View>

      <View style={styles.form}>
        <Input
          label="Property name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Palm View Lodge"
        />

        <Input
          label="Area"
          value={area}
          onChangeText={setArea}
          placeholder="e.g. Umuchima, Owerri"
          hint="Used by the location filter."
        />

        <Input
          label="Full address"
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. 12 School Road, Umuchima"
        />

        <Input
          label="Yearly rent"
          value={price}
          onChangeText={(value) => setPrice(digitsOnly(value))}
          placeholder="e.g. 180000"
          keyboardType="number-pad"
          hint={
            priceAmount > 0
              ? `Tenants will see ${formatPrice(priceAmount)}`
              : "Enter the amount in naira."
          }
        />

        <View style={styles.field}>
          <Text style={styles.label}>Condition</Text>
          <View style={styles.pills}>
            {CONDITIONS.map((option) => {
              const selected = condition === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setCondition(option)}
                  style={[styles.pill, selected && styles.pillActive]}
                >
                  <Text
                    style={[styles.pillText, selected && styles.pillTextActive]}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Input
          label="Short note"
          value={shortNote}
          onChangeText={setShortNote}
          placeholder="e.g. Self-contain, 5 minutes from campus"
        />

        <TextArea
          label="Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Amenities, water, power, security, house rules..."
        />

        <View style={styles.field}>
          <View style={styles.mediaHeader}>
            <Text style={styles.label}>Photos & videos</Text>
            <Text style={styles.mediaCount}>
              {totalMedia}/{MAX_MEDIA}
            </Text>
          </View>

          {existingMedia.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.mediaRow}
            >
              {existingMedia.map((media) => (
                <View key={media.id} style={styles.mediaItem}>
                  {media.kind === "video" ? (
                    <View style={styles.videoTile}>
                      <Text style={styles.videoTileText}>▶ Video</Text>
                    </View>
                  ) : (
                    <Image
                      source={media.url}
                      style={styles.mediaImage}
                      contentFit="cover"
                    />
                  )}
                  <Pressable
                    onPress={() => removeExisting(media)}
                    style={styles.removeMedia}
                    hitSlop={6}
                    accessibilityLabel="Remove media"
                  >
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      size={14}
                      color="#FFF"
                    />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}

          <MediaPicker
            mediaType="mixed"
            maxCount={Math.max(0, MAX_MEDIA - existingMedia.length)}
            onChange={setNewFiles}
          />
        </View>

        <View style={styles.publishRow}>
          <View style={styles.publishText}>
            <Text style={styles.rowLabel}>Published</Text>
            <Text style={styles.rowHint}>
              {isPublished
                ? "Visible to everyone in the app."
                : "Saved as a draft. Only you can see it."}
            </Text>
          </View>
          <Switch
            value={isPublished}
            onValueChange={setIsPublished}
            trackColor={{ false: "#D9D9D9", true: "#0077BE" }}
            thumbColor="#FFFFFF"
            ios_backgroundColor="#D9D9D9"
          />
        </View>

        <Button
          title={busy ? "Saving..." : lodge ? "Save changes" : "Publish property"}
          onPress={save}
          loading={busy}
          disabled={busy}
        />

        {lodge && (
          <Pressable
            onPress={confirmDelete}
            disabled={busy}
            style={({ pressed }) => [
              styles.delete,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <HugeiconsIcon icon={Delete02Icon} size={18} color="#E5484D" />
            <Text style={styles.deleteText}>Delete property</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 20, paddingBottom: 16 },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  headerText: { flex: 1, gap: 4 },
  title: {
    fontFamily: "SpaceGroteskBold",
    fontSize: 22,
    color: "#111",
  },
  subtitle: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 13,
    lineHeight: 19,
    color: "#777",
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  form: { gap: 18 },
  field: { gap: 8 },
  label: {
    fontFamily: "SpaceGroteskMedium",
    fontSize: 14,
    color: "#222",
  },
  pills: { flexDirection: "row", gap: 8 },
  pill: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    backgroundColor: "#F2F2F2",
  },
  pillActive: { backgroundColor: "#111" },
  pillText: {
    fontFamily: "SpaceGroteskMedium",
    fontSize: 13,
    color: "#333",
  },
  pillTextActive: { color: "#FFF" },
  mediaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mediaCount: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#888",
  },
  mediaRow: { gap: 10, paddingVertical: 2 },
  mediaItem: {
    width: 88,
    height: 88,
    borderRadius: 12,
    overflow: "visible",
  },
  mediaImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    backgroundColor: "#EEE",
  },
  videoTile: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1D1D1F",
  },
  videoTileText: {
    fontFamily: "SpaceGroteskMedium",
    fontSize: 12,
    color: "#FFF",
  },
  removeMedia: {
    position: "absolute",
    top: -7,
    right: -7,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E53935",
    borderWidth: 2,
    borderColor: "#FFF",
  },
  publishRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: "#F7F9FA",
  },
  publishText: { flex: 1, gap: 3 },
  rowLabel: {
    fontFamily: "SpaceGroteskSemiBold",
    fontSize: 14,
    color: "#111",
  },
  rowHint: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    lineHeight: 17,
    color: "#777",
  },
  delete: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 50,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#F1D4D5",
    backgroundColor: "#FFF",
  },
  deleteText: {
    fontFamily: "SpaceGroteskSemiBold",
    fontSize: 14,
    color: "#E5484D",
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
});
