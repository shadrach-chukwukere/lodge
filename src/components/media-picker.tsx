import { Cancel01Icon, Upload01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useMediaPicker, type SelectedMedia } from "@/hooks/use-media-picker";

type MediaPickerProps = {
  minCount?: number;
  maxCount?: number;
  onChange?: (media: SelectedMedia[]) => void;
};

export default function MediaPicker({
  minCount = 1,
  maxCount = 5,
  onChange,
}: MediaPickerProps) {
  const { media, pickMedia, removeMedia, loading, error } = useMediaPicker({
    mediaType: "image",
    mode: "multiple",
    minCount,
    maxCount,
    imageQuality: 0.8,
  });

  useEffect(() => {
    onChange?.(media);
  }, [media, onChange]);

  const uploadButton = (
    <Pressable
      onPress={pickMedia}
      disabled={loading || media.length >= maxCount}
      style={({ pressed }) => [
        styles.uploadButton,
        pressed && styles.pressed,
        media.length === 0 && styles.emptyUploadButton,
        media.length >= maxCount && styles.disabled,
      ]}
    >
      <View style={styles.uploadIcon}>
        <HugeiconsIcon
          icon={Upload01Icon}
          size={22}
          color="#171717"
          strokeWidth={1.8}
        />
      </View>

      <Text style={styles.uploadText}>{loading ? "Loading..." : "Upload"}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          media.length === 0 && styles.emptyContent,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {media.map((item) => (
          <View key={item.id} style={styles.imageWrapper}>
            <Image
              source={{ uri: item.processedUri }}
              style={styles.image}
              contentFit="cover"
              transition={150}
            />

            <Pressable
              onPress={() => removeMedia(item.id)}
              hitSlop={8}
              style={styles.removeButton}
            >
              <HugeiconsIcon
                icon={Cancel01Icon}
                size={16}
                color="#FFFFFF"
                strokeWidth={2}
              />
            </Pressable>
          </View>
        ))}

        {uploadButton}
      </ScrollView>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : (
        <Text style={styles.helperText}>
          {media.length}/{maxCount} images selected
          {minCount > 1 ? ` · Minimum ${minCount}` : ""}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 8,
  },
  scrollContent: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  imageWrapper: {
    width: 88,
    height: 88,
    position: "relative",
    borderRadius: 12,
    backgroundColor: "#F3F3F3",
  },
  image: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  removeButton: {
    position: "absolute",
    top: -7,
    right: -7,
    width: 25,
    height: 25,
    borderRadius: 14,
    backgroundColor: "#E53935",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  uploadButton: {
    width: 88,
    height: 88,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D4D4D4",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "#FAFAFA",
  },
  emptyUploadButton: {
    width: 112,
    height: 112,
    borderRadius: 14,
  },
  uploadIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  uploadText: {
    fontFamily: "SpaceGroteskMedium",
    fontSize: 12,
    color: "#171717",
  },
  helperText: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#888888",
  },
  errorText: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#DC2626",
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.4,
  },
});
