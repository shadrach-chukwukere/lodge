import { Camera01Icon } from "@/lib/icons";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Image } from "expo-image";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useMediaPicker, type SelectedMedia } from "@/hooks/use-media-picker";
import { initials } from "@/lib/format";

type ProfilePicturePickerProps = {
  imageUrl?: string | null;
  name?: string | null;
  onChange?: (image: SelectedMedia | null) => void;
  size?: number;
};

export default function ProfilePicturePicker({
  imageUrl = null,
  name,
  onChange,
  size = 104,
}: ProfilePicturePickerProps) {
  const { media, pickMedia, loading, error } = useMediaPicker({
    mediaType: "image",
    mode: "single",
    minCount: 0,
    maxCount: 1,
    imageQuality: 0.8,
    allowsEditing: true,
    maxFileSizeBytes: 5 * 1024 * 1024,
  });

  const selectedImage = media[0] ?? null;
  const previewUri = selectedImage?.processedUri || imageUrl;

  useEffect(() => {
    onChange?.(selectedImage);
  }, [selectedImage, onChange]);

  return (
    <View style={styles.container}>
      <Pressable
        onPress={pickMedia}
        disabled={loading}
        style={({ pressed }) => [
          styles.avatarWrapper,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
          pressed && styles.pressed,
        ]}
      >
        {previewUri ? (
          <Image
            source={{ uri: previewUri }}
            style={styles.avatar}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <Text style={[styles.initials, { fontSize: size * 0.3 }]}>
            {initials(name)}
          </Text>
        )}

        <View style={styles.cameraButton}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <HugeiconsIcon
              icon={Camera01Icon}
              size={17}
              color="#FFFFFF"
              strokeWidth={2}
            />
          )}
        </View>
      </Pressable>

      <Text style={styles.title}>Profile picture</Text>
      <Text style={styles.subtitle}>Tap to change your photo</Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 6,
  },
  avatarWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
    backgroundColor: "#EAF4FA",
    borderWidth: 1,
    borderColor: "#D6E8F3",
  },
  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 100,
  },
  initials: {
    fontFamily: "SpaceGroteskBold",
    color: "#0077BE",
  },
  cameraButton: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#171717",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  title: {
    fontFamily: "SpaceGroteskMedium",
    fontSize: 14,
    color: "#171717",
    marginTop: 5,
  },
  subtitle: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#888888",
  },
  error: {
    fontFamily: "SpaceGroteskRegular",
    fontSize: 12,
    color: "#DC2626",
  },
  pressed: {
    opacity: 0.75,
  },
});
