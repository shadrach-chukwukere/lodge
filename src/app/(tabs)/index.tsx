import { Lodge, LodgeFeed } from "@/components/browser";
import { ScreenContainer } from "@/components/containers";
import { StyleSheet, View } from "react-native";

const LODGES: Lodge[] = [
  {
    id: "1",
    name: "Palm View Lodge",
    location: "Yaba, Lagos",
    price: "₦350,000/year",
    shortNote: "Self-contain, 5 minutes from campus.",
    description:
      "Tiled room with private bathroom and kitchen, borehole water, fenced compound and a prepaid meter.",
    media: {
      type: "image",
      urls: [
        "https://picsum.photos/id/1018/800/1400",
        "https://picsum.photos/id/1025/800/1400",
      ],
    },
    agent: {
      name: "Ada",
      avatar: "https://i.pravatar.cc/100",
      whatsapp: "2348012345678",
    },
    likes: 24,
  },
  {
    id: "2",
    name: "Green Court",
    location: "Akoka, Lagos",
    price: "₦500,000/year",
    shortNote: "Spacious mini flat with steady water.",
    description:
      "One bedroom and parlour, wardrobe, parking space and security at night.",
    media: {
      type: "video",
      url: "https://www.pexels.com/download/video/40467236/",
    },
    agent: {
      name: "Tunde",
      avatar: "https://i.pravatar.cc/101",
      whatsapp: "2348012345678",
    },
    likes: 57,
  },
];

export default function Index() {
  return (
    <ScreenContainer
      backgroundColor="#000000"
      scrollEnabled={false}
      keyboardAvoiding={false}
      contentContainerStyle={styles.content}
    >
      <View style={styles.feed}>
        <LodgeFeed lodges={LODGES} bottomOffset={90} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    backgroundColor: "#000000",
  },
  feed: {
    flex: 1,
  },
});
