import { StyleSheet, Text, View } from "react-native";
import { familyCoverageMemberships, type FamilyRecord } from "../domain/hkele";
import { colors } from "../theme/tokens";

export function FamilyListBadges({ family }: { family: FamilyRecord }) {
  const lists = familyCoverageMemberships(family);
  return (
    <View style={styles.group}>
      {lists.length ? lists.map(list => <Text key={list} accessibilityLabel={list+"% core list"} style={styles.badge}>{list}%</Text>)
        : <Text style={styles.plain}>Full database</Text>}
    </View>
  );
}

const styles=StyleSheet.create({
  group:{flexDirection:"row",flexWrap:"wrap",alignItems:"center",gap:4},
  badge:{fontSize:15,lineHeight:21,fontWeight:"700",backgroundColor:colors.primarySoft,color:colors.primary,
    borderRadius:6,overflow:"hidden",paddingHorizontal:7,paddingVertical:2},
  plain:{fontSize:15,lineHeight:21,color:colors.muted},
});
