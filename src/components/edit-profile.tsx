import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import TextArea from "@/components/ui/textarea";
import ProfilePicturePicker from "@/components/ui/avatar-picker";
import { useHaptics } from "@/hooks/use-haptics";
import { getErrorMessage } from "@/lib/errors";
import { saveProfile } from "@/lib/profiles";
import type { Profile } from "@/lib/types";
import type { SelectedMedia } from "@/hooks/use-media-picker";
import { useState } from "react";
import {
  Alert,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";

type Props = {
  profile: Profile;
  onDone: () => void;
  onSaved: () => Promise<void> | void;
};

export default function EditProfile({ profile, onDone, onSaved }: Props) {
  const { width } = useWindowDimensions();
  const isSmallScreen = width < 380;
  const haptics = useHaptics();

  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatar, setAvatar] = useState<SelectedMedia | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!fullName.trim()) {
      Alert.alert("Add your name", "Your name is shown to other users.");
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        id: profile.id,
        fullName,
        phone,
        bio,
        avatar,
      });
      await onSaved();
      await haptics.success();
      onDone();
    } catch (error) {
      Alert.alert("Could not update profile", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, isSmallScreen && styles.smallContainer]}>
      <ProfilePicturePicker
        imageUrl={profile.avatar_url}
        name={profile.full_name}
        onChange={setAvatar}
      />

      <View style={styles.form}>
        <Input
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter your full name"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
        />

        <Input
          label="WhatsApp number"
          value={phone}
          onChangeText={setPhone}
          placeholder="e.g. 2348012345678"
          autoCapitalize="none"
          autoComplete="tel"
          keyboardType="phone-pad"
          returnKeyType="next"
          hint="Include your country code so WhatsApp opens correctly."
        />

        <TextArea
          label="About you"
          value={bio}
          onChangeText={setBio}
          placeholder="Tell students a little about yourself"
        />

        <Button
          title={saving ? "Saving..." : "Update profile"}
          onPress={save}
          loading={saving}
          disabled={saving}
        />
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
