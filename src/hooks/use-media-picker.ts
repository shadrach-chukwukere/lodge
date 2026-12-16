import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useMemo, useState } from "react";

export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

type MediaType = "image" | "video" | "mixed";
type SelectionMode = "single" | "multiple";

export type SelectedMedia = {
  id: string;
  uri: string;
  processedUri: string;
  file: File; // Expo File, not the global File
  fileName: string;
  mimeType: string;
  mediaType: "image" | "video";
  fileSize: number;
};

type UseMediaPickerProps = {
  mediaType?: MediaType;
  mode?: SelectionMode;
  maxCount?: number;
  minCount?: number;
  imageQuality?: number;
  allowsEditing?: boolean;
  maxFileSizeBytes?: number;
};

export function useMediaPicker({
  mediaType = "image",
  mode = "multiple",
  maxCount = 5,
  minCount = 1,
  imageQuality = 0.8,
  allowsEditing = false,
  maxFileSizeBytes = MAX_MEDIA_BYTES,
}: UseMediaPickerProps = {}) {
  const [media, setMedia] = useState<SelectedMedia[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const limit = mode === "single" ? 1 : maxCount;

  const uris = useMemo(() => media.map((item) => item.processedUri), [media]);
  const files = useMemo(() => media.map((item) => item.file), [media]);
  const isValid = media.length >= minCount && media.length <= limit;

  const processFile = useCallback(
    async (asset: ImagePicker.ImagePickerAsset): Promise<SelectedMedia> => {
      const isImage = asset.type !== "video";
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      let processedUri = asset.uri;
      let fileName = asset.fileName || `${id}.${isImage ? "jpg" : "mp4"}`;
      let mimeType = asset.mimeType || (isImage ? "image/jpeg" : "video/mp4");

      if (isImage) {
        const image = await ImageManipulator.manipulate(
          asset.uri,
        ).renderAsync();
        const result = await image.saveAsync({
          compress: imageQuality,
          format: SaveFormat.JPEG,
        });

        processedUri = result.uri;
        fileName = `${id}.jpg`;
        mimeType = "image/jpeg";
      }

      const file = new File(processedUri);

      return {
        id,
        uri: asset.uri,
        processedUri,
        file,
        fileName,
        mimeType,
        mediaType: isImage ? "image" : "video",
        fileSize: file.size ?? asset.fileSize ?? 0,
      };
    },
    [imageQuality],
  );

  const pickMedia = useCallback(async () => {
    if (loading) return;
    setError(null);

    // In single mode a new pick replaces the old one
    const remaining = mode === "single" ? 1 : limit - media.length;

    if (remaining <= 0) {
      setError(`You can only select ${limit} file(s).`);
      return;
    }

    try {
      setLoading(true);

      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError("Media library permission is required.");
        return;
      }

      // A selection limit of 1 uses the single picker
      const multiple = mode === "multiple" && remaining > 1;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes:
          mediaType === "image"
            ? ["images"]
            : mediaType === "video"
              ? ["videos"]
              : ["images", "videos"],
        allowsMultipleSelection: multiple,
        selectionLimit: multiple ? remaining : 1,
        allowsEditing:
          mode === "single" && mediaType === "image" && allowsEditing,
        quality: 1,
      });

      if (result.canceled) return;

      const processed = await Promise.all(
        result.assets.slice(0, remaining).map(processFile),
      );
      const selected = processed.filter(
        (item) => item.fileSize <= maxFileSizeBytes,
      );

      if (selected.length < processed.length) {
        const limitMb = Math.max(
          1,
          Math.round(maxFileSizeBytes / (1024 * 1024)),
        );
        setError(
          selected.length === 0
            ? `That file is too large. Choose a file under ${limitMb} MB.`
            : `Some files were skipped because they exceed the ${limitMb} MB limit.`,
        );
      }

      if (selected.length === 0) return;

      setMedia((current) =>
        mode === "single"
          ? selected
          : [...current, ...selected].slice(0, limit),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to select media.");
    } finally {
      setLoading(false);
    }
  }, [
    loading,
    media.length,
    limit,
    mediaType,
    mode,
    allowsEditing,
    maxFileSizeBytes,
    processFile,
  ]);

  const removeMedia = useCallback((id: string) => {
    setMedia((current) => current.filter((item) => item.id !== id));
    setError(null);
  }, []);

  const clearMedia = useCallback(() => {
    setMedia([]);
    setError(null);
  }, []);

  const validate = useCallback(() => {
    if (media.length < minCount) {
      setError(`Please select at least ${minCount} file(s).`);
      return false;
    }

    if (media.length > limit) {
      setError(`You can only select ${limit} file(s).`);
      return false;
    }

    setError(null);
    return true;
  }, [media.length, minCount, limit]);

  return {
    media,
    uris,
    files,
    loading,
    error,
    isValid,
    pickMedia,
    removeMedia,
    clearMedia,
    validate,
  };
}
