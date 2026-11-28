import { GuideInvitation } from "../components/FirstVisitGuide";
import { useAppDimensions } from "../components/useAppDimensions";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import classroomHero from "../../assets/learning-classroom-hero.png";
import type { AppRoute } from "../components/NavigationBar";
import { colors, spacing } from "../theme/tokens";

const tasks = [
  {
    route: "check",
    title: "Check a text",
    description: "Paste a passage or scan printed English, then review the words in context.",
  },
  {
    route: "browse",
    title: "Find words",
    description: "Search a word, or describe what you need with AI.",
  },
  {
    route: "list",
    title: "Keep selected words",
    description: "Collect words, then copy them into your lesson materials.",
  },
] as const;

export function HomeScreen({ onNavigate, selectedWordCount = 0, guideInvitation }: { onNavigate: (route: AppRoute) => void; selectedWordCount?: number; guideInvitation?: { onStart: () => void; onDismiss: () => void } | undefined }) {
  const { width } = useAppDimensions();
  const wide = width >= 840;
  const contentWidth = Math.min(width, 1180) - spacing.lg * 2;
  const imageHeight = (wide ? (contentWidth - spacing.lg) / 2 : contentWidth) / 1.5;
  const illustration = (
    <View style={[styles.illustration, wide && styles.half]}>
      <Image
        accessibilityLabel="A teacher and learners reviewing English vocabulary together with books and a laptop"
        resizeMode="contain"
        source={classroomHero}
        style={[styles.image, { height: imageHeight }]}
      />
    </View>
  );
  return (
    <View style={[styles.content, !wide && styles.compactContent]}>
      <Text style={styles.brand}>HK-ELE · Hong Kong English Language Education</Text>
      {guideInvitation ? <GuideInvitation {...guideInvitation} /> : null}
      <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.introduction, wide && styles.half]}>
          {wide ? <Text style={styles.eyebrow}>FOR HONG KONG TEACHERS</Text> : null}
          <Text
            accessibilityRole="header"
            aria-level={1}
            style={[styles.heading, wide && styles.headingWide]}
          >
            Find the words your lesson needs.
          </Text>
          <Text style={styles.description}>
            Check lesson texts and choose words to teach, with frequency and Hong Kong textbook records.
          </Text>
        </View>
        {wide ? illustration : null}
      </View>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>
        Start with your lesson
      </Text>
      <View style={styles.tasks}>
        {tasks.filter(task => task.route !== "list" || selectedWordCount > 0).map((task, index) => (
          <Pressable
            accessibilityLabel={`Start ${task.title}`}
            accessibilityRole="button"
            key={task.route}
            onPress={() => onNavigate(task.route)}
            style={({ pressed }) => [
              styles.task,
              wide && styles.taskWide,
              index === 0 && styles.primaryTask,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.taskTitle}>{task.title} →</Text>
            <Text style={styles.taskDescription}>{task.description}</Text>
          </Pressable>
        ))}
      </View>
      {wide ? null : illustration}
    </View>
  );
}
const styles = StyleSheet.create({
  content: {
    alignSelf: "center",
    gap: spacing.lg,
    maxWidth: 1180,
    padding: spacing.lg,
    width: "100%",
  },
  compactContent: { gap: spacing.md },
  brand: { color: colors.primary, fontSize: 18, fontWeight: "600", lineHeight: 27 },
  hero: { gap: spacing.lg, alignItems: "stretch" },
  heroWide: { flexDirection: "row", alignItems: "center" },
  introduction: { gap: spacing.md, minWidth: 0 },
  half: { flex: 1 },
  eyebrow: { color: colors.muted, fontSize: 18, fontWeight: "600", lineHeight: 26 },
  heading: { color: colors.ink, fontSize: 34, fontWeight: "700", lineHeight: 41 },
  headingWide: { fontSize: 46, lineHeight: 54 },
  description: { color: colors.ink, fontSize: 20, lineHeight: 28 },
  illustration: {
    overflow: "hidden",
    borderRadius: 20,
    backgroundColor: "#F3EBDD",
    minWidth: 0,
  },
  image: { width: "100%", aspectRatio: 1.5 },
  sectionTitle: { color: colors.ink, fontSize: 23, fontWeight: "600", lineHeight: 30 },
  tasks: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  task: {
    flex: 1,
    minWidth: 240,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.md,
  },
  taskWide: { minHeight: 160 },
  primaryTask: { backgroundColor: "#e7f2eb", borderColor: "#b4d2c0" },
  taskTitle: { color: colors.ink, fontSize: 21, fontWeight: "600", lineHeight: 28 },
  taskDescription: { color: colors.muted, fontSize: 18, lineHeight: 27 },
  note: { color: colors.muted, fontSize: 18, lineHeight: 26 },
  pressed: { opacity: 0.75 },
});
