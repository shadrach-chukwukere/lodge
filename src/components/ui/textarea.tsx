import { Fonts } from "@/constants/fonts";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";

type TextAreaProps = TextInputProps & {
  label: string;
  error?: string;
};

export default function TextArea({
  label,
  error,
  style,
  ...props
}: TextAreaProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        multiline
        textAlignVertical="top"
        placeholderTextColor="#999999"
        style={[styles.input, style]}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 8,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: "#222222",
  },
  input: {
    width: "100%",
    minHeight: 108,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: "#171717",
    backgroundColor: "#FFFFFF",
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: "#DC2626",
  },
});
