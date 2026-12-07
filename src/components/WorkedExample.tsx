import { AppModal } from "./AppModal";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type DimensionValue } from "react-native";
import content from "../content/mobileGuide.json";
import captureData from "../content/visualGuideCaptures.json";
import { guideImages } from "../content/guideImages";
import { ActionButton } from "./ActionButton";
import { colors } from "../theme/tokens";

export const guideTopics = { browse: "Find words", check: "Check a text" } as const;
export type GuideTopic = keyof typeof guideTopics;
export const guideLabel = (topic: GuideTopic) => guideTopics[topic] + " guide";
type Callout = string[];
interface Panel { id: string; title: string; callouts: Callout[]; note: string }
interface Step { id: string; title: string; intro?: string; panels: Panel[]; optional?: Panel[]; optionalTitle?: string; explanation?: Callout[]; note?: string; listLink?: boolean }
export const guideSteps: Record<GuideTopic, Step[]> = content;
const captures = captureData as Record<string, {width:number;height:number;markers:{left:number;top:number;width:number;height:number;badge?:"above-end"}[]}>;
const percent = (n:number) => `${n}%` as DimensionValue;
function Copy({text}:{text:string}) {
  return <>{text.split("**").map((part,index)=>index%2 ? <Text key={index} style={styles.bold}>{part}</Text> : part)}</>;
}
function Notes({items,lettered=true,showTitles=true}:{items:Callout[];lettered?:boolean;showTitles?:boolean}) {
  return <View style={styles.notes}>{items.map(([title,copy],i)=><View key={title} style={styles.noteBox}>
    {lettered ? <Text accessible={false} style={styles.badge}>{String.fromCharCode(65+i)}</Text> : null}
    <View style={styles.noteText}>{showTitles ? <Text style={styles.label}>{title}</Text> : null}<Text style={styles.body}><Copy text={copy!}/></Text></View>
  </View>)}</View>;
}
function Figure({panel}:{panel:Panel}) {
  const [enlarged,setEnlarged]=useState(false);
  const {width,height,markers}=captures[panel.id]!;
  const picture=<View testID={`guide-figure-${panel.id}`} style={[styles.frame,{aspectRatio:width/height}]}>
    <Image source={guideImages[panel.id]!} accessibilityLabel={panel.title} style={styles.image} resizeMode="contain"/>
    {markers.map((mark,i)=><View key={i} testID="guide-marker" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      style={[styles.marker,{left:percent(mark.left),top:percent(mark.top),width:percent(mark.width),height:percent(mark.height)}]}>
      <Text style={[styles.badge,styles.markerBadge,mark.badge==="above-end"&&styles.markerBadgeAbove]}>{String.fromCharCode(65+i)}</Text>
    </View>)}
  </View>;
  return <View style={styles.panel}>
    <Text accessibilityRole="header" aria-level={3} style={styles.label}>{panel.title}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Enlarge screenshot: ${panel.title}`} onPress={()=>setEnlarged(true)}>{picture}</Pressable>
    <Notes items={panel.callouts} showTitles={panel.callouts.length>1}/>
    {panel.note ? <Text style={styles.note}><Copy text={panel.note}/></Text>:null}
    <AppModal visible={enlarged} transparent animationType="fade" onRequestClose={()=>setEnlarged(false)}>
      <View style={styles.zoom}><ActionButton label="Close screenshot" onPress={()=>setEnlarged(false)}/>
        <Text style={styles.hint}>Swipe left or right to see the whole screenshot.</Text>
        <ScrollView horizontal><ScrollView contentContainerStyle={{width:Math.max(600,width/2),paddingBottom:24}}>{picture}</ScrollView></ScrollView>
      </View>
    </AppModal>
  </View>;
}
export function WorkedExample({topic,stepIndex,onListHelp}:{topic:GuideTopic;stepIndex:number;onListHelp:()=>void}) {
  const [expanded,setExpanded]=useState(false);
  const step=guideSteps[topic][stepIndex]!;
  return <View style={styles.content}>
    <Text accessibilityRole="header" aria-level={2} accessibilityLiveRegion="polite" style={styles.title}>{step.title}</Text>
    {step.intro ? <Text style={styles.note}><Copy text={step.intro}/></Text>:null}
    <Text style={styles.hint}>Tap a screenshot to enlarge it.</Text>
    {step.panels.map(panel=><Figure key={panel.id} panel={panel}/>)}
    {step.explanation ? <Notes items={step.explanation} lettered={false}/>:null}
    {step.optional ? <><ActionButton kind="secondary" label={expanded ? "Hide extra example" : step.optionalTitle!} onPress={()=>setExpanded(!expanded)}/>
      {expanded ? step.optional.map(panel=><Figure key={panel.id} panel={panel}/>):null}</>:null}
    {step.note ? <Text style={styles.note}><Copy text={step.note}/></Text>:null}
    {step.listLink ? <ActionButton kind="secondary" label="About the three lists" onPress={onListHelp}/>:null}
  </View>;
}
const styles=StyleSheet.create({
 content:{gap:16},panel:{gap:10},title:{fontSize:20,lineHeight:27,fontWeight:"700",color:colors.ink},
 label:{fontSize:16,lineHeight:23,fontWeight:"700",color:colors.ink},body:{fontSize:16,lineHeight:23,color:colors.ink},bold:{fontWeight:"700"},
 frame:{width:"100%",position:"relative",backgroundColor:colors.canvas,borderRadius:8},image:{width:"100%",height:"100%",borderRadius:8},
 marker:{position:"absolute",borderWidth:2,borderColor:"#91420E",borderRadius:4},
 badge:{width:20,height:20,borderRadius:10,backgroundColor:"#91420E",color:"white",textAlign:"center",fontSize:14,lineHeight:20,fontWeight:"700",overflow:"hidden"},
 markerBadge:{position:"absolute",left:0,top:-11},notes:{gap:8},noteBox:{flexDirection:"row",gap:8,borderWidth:1,borderColor:colors.border,borderRadius:8,backgroundColor:"#FFFCF8",padding:10},noteText:{flex:1,minWidth:0,gap:4},
 markerBadgeAbove:{left:"auto",right:0,top:-22},
 note:{fontSize:14,lineHeight:21,color:colors.ink},hint:{fontSize:14,lineHeight:20,color:colors.muted},zoom:{flex:1,padding:12,paddingTop:40,backgroundColor:colors.surface,gap:12},
});
