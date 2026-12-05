import { StyleSheet, Text, View } from "react-native";
import { familyCoverageMemberships, type FamilyRecord } from "../domain/hkele";
import { colors, typeScale } from "../theme/tokens";

export function FamilyListBadges({ family, showOutside = true }: { family: FamilyRecord; showOutside?: boolean }) {
  const lists = familyCoverageMemberships(family);
  if (!lists.length && !showOutside) return null;
  return (
    <View style={styles.group}>
      {lists.length ? <Text style={styles.plain}>HK-ELE lists</Text> : null}
      {lists.length ? lists.map(list => <Text key={list} accessibilityLabel={"HK-ELE "+list+"% list"} style={styles.badge}>{list}%</Text>)
        : <Text style={styles.plain}>Outside HK-ELE lists</Text>}
    </View>
  );
}

const styles=StyleSheet.create({
  group:{flexDirection:"row",flexWrap:"wrap",alignItems:"center",gap:4},
  badge:{...typeScale.caption,fontWeight:"700",backgroundColor:colors.primarySoft,color:colors.primary,
    borderRadius:6,overflow:"hidden",paddingHorizontal:5,paddingVertical:1},
  plain:{...typeScale.caption,color:colors.muted},
});
