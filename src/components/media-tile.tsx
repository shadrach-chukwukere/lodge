import type { Lodge } from "@/components/browser";
import { Image } from "expo-image";
import {
    createVideoPlayer,
    useVideoPlayer,
    VideoView,
    type VideoThumbnail,
} from "expo-video";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  lodge: Lodge & { thumbnail?: string };
  width: number;
  onPress: () => void;
};

export function MediaTile({ lodge, width, onPress }: Props) {
  const [previewing, setPreviewing] = useState(false);
  const { media } = lodge;
  const isVideo = media.type === "video";

  return (
    <Pressable
      style={{ width, height: width * 1.4, backgroundColor: "#222" }}
      onPress={onPress} // quick tap opens the viewer
      delayLongPress={200}
      onLongPress={isVideo ? () => setPreviewing(true) : undefined} // hold to play
      onPressOut={() => setPreviewing(false)} // let go to stop
    >
      {media.type === "video" ? (
        <>
          <VideoPoster url={media.url} thumbnail={lodge.thumbnail} />
          {previewing && <VideoPreview url={media.url} />}
        </>
      ) : (
        <Image
          source={lodge.thumbnail ?? media.urls[0]}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      )}

      {isVideo && !previewing && <Text style={styles.badge}>▶</Text>}
      {media.type === "image" && media.urls.length > 1 && (
        <Text style={styles.badge}>❐ {media.urls.length}</Text>
      )}
    </Pressable>
  );
}

// Still picture for a video: your thumbnail, or a frame taken from the video
function VideoPoster({ url, thumbnail }: { url: string; thumbnail?: string }) {
  const [frame, setFrame] = useState<VideoThumbnail | null>(null);

  useEffect(() => {
    if (thumbnail) return;
    let cancelled = false;
    const player = createVideoPlayer(url);
    let started = false;

    const grab = async () => {
      if (started) return;
      started = true;
      try {
        const [result] = await player.generateThumbnailsAsync(1);
        if (!cancelled) setFrame(result);
      } catch {
        // keep the dark tile
      }
    };

    const subscription = player.addListener("statusChange", ({ status }) => {
      if (status === "readyToPlay") grab();
    });
    if (player.status === "readyToPlay") grab();

    return () => {
      cancelled = true;
      subscription.remove();
      player.release();
    };
  }, [url, thumbnail]);

  return (
    <Image
      source={thumbnail ?? frame}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
    />
  );
}

// Mounted only while the finger is held down
function VideoPreview({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.muted = true;
    p.loop = true;
    p.play();
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: 6,
    right: 8,
    color: "#FFF",
    fontSize: 12,
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowRadius: 4,
  },
});
