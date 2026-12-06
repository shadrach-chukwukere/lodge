import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

const KEY = "signed-in";
let state = { signedIn: false, ready: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY)
  .then((v) => (state = { signedIn: v === "1", ready: true }))
  .catch(() => (state = { signedIn: false, ready: true }))
  .finally(emit);

export function setSignedIn(value: boolean) {
  state = { ...state, signedIn: value };
  AsyncStorage.setItem(KEY, value ? "1" : "0").catch(() => {});
  emit();
}

export function useAuth() {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => state,
  );
}
