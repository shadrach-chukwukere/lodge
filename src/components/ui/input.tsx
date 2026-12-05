import { Fonts } from "@/constants/fonts";
import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  useWindowDimensions,
} from "react-native";

type InputProps = TextInputProps & {
  label: string;
  error?: string;
};

export default function Input({
  label,
  error,
  style,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const { width } = useWindowDimensions();

  const isSmallScreen = width < 380;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, isSmallScreen && styles.smallLabel]}>
        {label}
      </Text>

      <TextInput
        {...props}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        placeholderTextColor="#999999"
        style={[
          styles.input,
          isSmallScreen && styles.smallInput,
          focused && styles.focused,
          error && styles.errorBorder,
          style,
        ]}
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
  smallLabel: {
    fontSize: 13,
  },
  input: {
    width: "100%",
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#E5E5E5",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: "#171717",
    backgroundColor: "#FFFFFF",
  },
  smallInput: {
    minHeight: 48,
    fontSize: 14,
  },
  focused: {
    borderColor: "#171717",
  },
  errorBorder: {
    borderColor: "#DC2626",
  },
  errorText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: "#DC2626",
  },
});
