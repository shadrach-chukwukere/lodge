import { Camera01Icon, UserIcon } from "@hugeicons/core-free-icons";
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

type ProfilePicturePickerProps = {
  imageUrl?: string | null;
  onChange?: (image: SelectedMedia | null) => void;
  size?: number;
};

export default function ProfilePicturePicker({
  imageUrl = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfkD3KoBQF19psCD1yaXH2kWx864K7GHZbAGemCAKIdP1UjyZG0SsfpAg&s",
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
          <HugeiconsIcon
            icon={UserIcon}
            size={size * 0.45}
            color="#999999"
            strokeWidth={1.5}
          />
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
    backgroundColor: "#F2F2F2",
    borderWidth: 1,
    borderColor: "#EAEAEA",
  },
  avatar: {
    width: "100%",
    height: "100%",
    borderRadius: 100,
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
