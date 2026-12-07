import { AppModal } from "./AppModal";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/tokens";
import { ActionButton } from "./ActionButton";

export interface ChoiceOption { value: string; label: string; colour?: string }
export function MultiChoiceSheet({ title, visible, options, selected, onChange, onClose, onAfterClose, status, selectAll = false }: {
  title: string; visible: boolean; options: readonly ChoiceOption[]; selected: readonly string[];
  onChange: (values: string[]) => void; onClose: () => void; onAfterClose: () => void; status: string; selectAll?: boolean;
}) {
  return <AppModal visible={visible} transparent animationType="fade" onRequestClose={onClose}
    onDismiss={() => requestAnimationFrame(onAfterClose)}>
    <View style={styles.backdrop}>
      <View accessible={false} onStartShouldSetResponder={() => true} onResponderRelease={onClose} style={StyleSheet.absoluteFill} />
      <View role="dialog" accessibilityViewIsModal accessibilityLabel={title} style={styles.sheet}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <ActionButton compact kind="secondary" label="Done" onPress={onClose} />
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.options}>
          {options.map(option => {
            const checked = selected.includes(option.value);
            return <Pressable key={option.value} accessibilityRole="checkbox" accessibilityLabel={option.label}
              accessibilityState={{ checked }} aria-checked={checked}
              onPress={() => onChange(checked ? selected.filter(value => value !== option.value) : [...selected, option.value])}
              style={[styles.option, checked && styles.checked]}>
              <Text accessible={false} style={[styles.checkbox, checked && styles.checkboxChecked]}>{checked ? "✓" : ""}</Text>
              <Text style={styles.label}>{option.label}</Text>
              {option.colour ? <View accessible={false} style={[styles.swatch, {backgroundColor: option.colour}]} /> : null}
            </Pressable>;
          })}
        </ScrollView>
        <View style={styles.actions}>
          {selectAll ? <ActionButton compact kind="secondary" label="Select all" onPress={() => onChange(options.map(o => o.value))} /> : null}
          <ActionButton compact kind="secondary" label="Clear selection" onPress={() => onChange([])} />
        </View>
      </View>
    </View>
  </AppModal>;
}
const styles = StyleSheet.create({
  backdrop: {flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: "rgba(0,0,0,0.4)"},
  sheet: {width: "100%", maxWidth: 500, maxHeight: "85%", padding: 12, paddingBottom: 24, gap: 8,
    borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: colors.surface},
  heading: {flexDirection: "row", alignItems: "center", gap: 8},
  title: {flex: 1, fontSize: 18, lineHeight: 24, fontWeight: "700", color: colors.ink},
  status: {fontSize: 14, lineHeight: 20, color: colors.muted},
  scroll: {flexShrink: 1}, options: {gap: 4, paddingBottom: 4},
  option: {minHeight: 48, padding: 10, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 6},
  checked: {backgroundColor: colors.primarySoft},
  checkbox: {width: 24, height: 24, borderWidth: 1, borderColor: colors.muted, borderRadius: 3,
    textAlign: "center", fontSize: 18, lineHeight: 22, color: colors.surface},
  checkboxChecked: {backgroundColor: colors.primary, borderColor: colors.primary},
  label: {flex: 1, fontSize: 16, lineHeight: 22, color: colors.ink},
  swatch: {width: 24, height: 3},
  actions: {flexDirection: "row", flexWrap: "wrap", gap: 8},
});
