import { AppModal } from "./AppModal";
import { useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import type { BrowseScope } from "../domain/hkele";
import { colors } from "../theme/tokens";
import { ActionButton } from "./ActionButton";

const choices: [BrowseScope, string][] = [
  ["full", "All entries"],
  ["core", "HK-ELE 90% list"],
  ["core95", "HK-ELE 95% list"],
  ["core98", "HK-ELE 98% list"],
];
export function WordListPicker({
  value,
  onChange,
  label = "HK-ELE lists",
  removable = false,
}: {
  value: BrowseScope;
  onChange: (value: BrowseScope) => void;
  label?: string;
  removable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<View>(null);
  const close = () => {
    setOpen(false);
    setTimeout(() => {
      if (Platform.OS === "web")
        (trigger.current as unknown as HTMLElement)?.focus?.({ preventScroll: true });
      else trigger.current?.focus();
    }, 0);
  };
  return (
    <View style={styles.row}>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        aria-haspopup="dialog"
        accessibilityLabel={`${label}: ${choices.find((c) => c[0] === value)?.[1]}`}
        onPress={() => setOpen(true)}
        style={styles.trigger}
      >
        <Text style={styles.text}>
          <Text style={styles.bold}>{label}</Text> · {choices.find((c) => c[0] === value)?.[1]} ▾
        </Text>
      </Pressable>
      {removable && value !== "full" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove word-list filter"
          onPress={() => onChange("full")}
          style={styles.remove}
        >
          <Text style={styles.text}>×</Text>
        </Pressable>
      ) : null}
      <AppModal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View accessible={false} onStartShouldSetResponder={() => true} onResponderRelease={close} style={StyleSheet.absoluteFill} />
          <View
            role="dialog"
            accessibilityViewIsModal
            accessibilityLabel={label}
            style={styles.sheet}
          >
            <View style={styles.row}>
              <Text accessibilityRole="header" style={[styles.text, styles.bold, { flex: 1 }]}>
                {label}
              </Text>
              <ActionButton compact kind="secondary" label="Close choices" onPress={close} />
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel={label}>
              {choices.map(([v, title]) => (
                <Pressable
                  key={v}
                  accessibilityRole="radio"
                  accessibilityLabel={title}
                  aria-checked={value === v}
                  accessibilityState={{ checked: value === v }}
                  onPress={() => {
                    onChange(v);
                    close();
                  }}
                  style={[styles.option, value === v && styles.selected]}
                >
                  <Text style={styles.text}>
                    {value === v ? "✓ " : ""}
                    {title}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </AppModal>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  trigger: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  remove: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 16, lineHeight: 22, color: colors.ink },
  bold: { fontWeight: "700" },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    width: "100%",
    maxWidth: 500,
    padding: 16,
    paddingBottom: 24,
    gap: 12,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: colors.surface,
  },
  option: {
    minHeight: 48,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 6,
  },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
});
