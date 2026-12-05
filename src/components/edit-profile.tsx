import { StyleSheet, View, useWindowDimensions } from "react-native";
import ProfilePicturePicker from "./ui/avatar=picker";
import Button from "./ui/button";
import Input from "./ui/input";

export default function EditProfile() {
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 380;

  return (
    <View style={[styles.container, isSmallScreen && styles.smallContainer]}>
      <ProfilePicturePicker onChange={(e) => console.log(e)} />

      <View style={styles.form}>
        <Input
          label="Full name"
          placeholder="Enter your full name"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
        />

        <Input
          label="WhatsApp No."
          placeholder="Enter your WhatsApp number"
          autoCapitalize="none"
          autoComplete="tel"
          keyboardType="phone-pad"
          returnKeyType="done"
        />
        <Button title={"Update  Profile"} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 24,
    paddingBottom: 24,
  },
  smallContainer: {
    gap: 18,
    paddingBottom: 16,
  },
  form: {
    width: "100%",
    gap: 18,
  },
});
