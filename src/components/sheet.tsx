import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetProps,
} from "@gorhom/bottom-sheet";
import { useCallback, useMemo, type ReactNode, type Ref } from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SheetProps = {
  ref?: Ref<BottomSheetModal>;
  onClose?: () => void;
  children: ReactNode;
  snapPoints?: (string | number)[];
  enablePanDownToClose?: boolean;
  enableBackdropDismiss?: boolean;
  animationConfigs?: BottomSheetProps["animationConfigs"];
  backgroundColor?: string;
  handleColor?: string;
  topSafeArea?: boolean;
  bottomSafeArea?: boolean;
  keyboardBehavior?: BottomSheetProps["keyboardBehavior"];
  scrollable?: boolean;
};

export function Sheet({
  ref,
  onClose,
  children,
  snapPoints: points = ["50%"],
  enablePanDownToClose = true,
  enableBackdropDismiss = true,
  animationConfigs,
  backgroundColor = "#FFFFFF",
  handleColor = "#D4D4D4",
  topSafeArea = true,
  bottomSafeArea = true,
  keyboardBehavior = "interactive",
  scrollable = false,
}: SheetProps) {
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => points, [points]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={enableBackdropDismiss ? "close" : "none"}
        opacity={0.45}
      />
    ),
    [enableBackdropDismiss],
  );

  return (
    <BottomSheetModal
      ref={ref}
      index={0}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose={enablePanDownToClose}
      topInset={topSafeArea ? insets.top : 0}
      bottomInset={bottomSafeArea ? insets.bottom : 0}
      animationConfigs={animationConfigs}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor }}
      handleIndicatorStyle={{ backgroundColor: handleColor }}
      keyboardBehavior={keyboardBehavior}
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onDismiss={onClose}
    >
      {scrollable ? (
        <BottomSheetScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView style={styles.content}>{children}</BottomSheetView>
      )}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
});
