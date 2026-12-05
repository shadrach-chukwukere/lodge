import { accentColour } from "@/constants/color";
import { Fonts } from "@/constants/fonts";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    type PressableProps,
} from "react-native";

type ButtonProps = PressableProps & {
  title: string;
  loading?: boolean;
  disabled?: boolean;
};

export default function Button({
  title,
  loading = false,
  disabled = false,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: isDisabled ? "#D1D5DB" : accentColour },
        pressed && !isDisabled && styles.pressed,
        typeof style === "function"
          ? style({
              pressed,
              hovered: false,
            })
          : style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: Fonts.semiBold,
  },
  pressed: {
    opacity: 0.85,
  },
});
