import { useEffect, useRef, useState } from "react";
import { browserNavigation } from "../services/browserNavigation";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing, typeScale } from "../theme/tokens";

export function AppMenu({
  onHelp,
  onOpenAbout,
  onFeedback,
  onPrivacy,
  onOffline,
  onSavedWords,
}: {
  onHelp: () => void;
  onOpenAbout: () => void;
  onFeedback: () => void;
  onPrivacy: () => void;
  onOffline: () => void;
  onSavedWords?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<View>(null);
  useEffect(() => {
    if (open && Platform.OS === "web") return browserNavigation()?.openLayer(() => setOpen(false));
  }, [open]);
  useEffect(() => {
    if (!open || Platform.OS !== "web") return;
    const wrapper = wrapperRef.current as unknown as HTMLElement | null;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOutside = (event: PointerEvent) => {
      if (!wrapper?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside, true);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside, true);
    };
  }, [open]);
  return (
    <View ref={wrapperRef} style={styles.wrapper}>
      <Pressable
        accessibilityLabel={open ? "Close menu" : "Open menu"}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>Menu</Text>
      </Pressable>
      {open ? (
        <View accessibilityLabel="Application menu" style={styles.menu}>
          <Pressable accessibilityRole="button" onPress={() => { setOpen(false); onHelp(); }} style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
            <Text style={styles.menuTitle}>Quick guide</Text>
          </Pressable>
          {onSavedWords ? <Pressable accessibilityRole="button" onPress={() => { setOpen(false); onSavedWords(); }} style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
            <Text style={styles.menuTitle}>Selected words</Text>
          </Pressable> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onOffline();
            }}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <Text style={styles.menuTitle}>Offline use</Text>
            <Text style={styles.menuNote}>Download the wordlist for this device</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onFeedback();
            }}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <Text style={styles.menuTitle}>Report a problem</Text>
            <Text style={styles.menuNote}>Help us improve HK-ELE</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onPrivacy();
            }}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <Text style={styles.menuTitle}>Your data choices</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              onOpenAbout();
            }}
            style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
          >
            <Text style={styles.menuTitle}>About HK-ELE</Text>
            <Text style={styles.menuNote}>Wordlist information and privacy</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  buttonText: { color: colors.primary, ...typeScale.control, fontWeight: "700" },
  menu: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 240,
    padding: spacing.xs,
    position: "absolute",
    right: 0,
    top: 48,
    zIndex: 20,
  },
  menuItem: { borderRadius: 9, gap: 2, minHeight: 48, padding: spacing.sm },
  menuNote: { color: colors.muted, ...typeScale.support },
  menuTitle: { color: colors.ink, ...typeScale.body, fontWeight: "700" },
  pressed: { opacity: 0.7 },
  wrapper: {
    alignItems: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    zIndex: 20,
  },
});
