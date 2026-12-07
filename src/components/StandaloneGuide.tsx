import { useEffect, useState } from "react";
import { View } from "react-native";
import { TeacherHelp } from "./TeacherHelp";
import { guideWindowUrl, type GuideLocation } from "../services/guideWindow";

export function StandaloneGuide({ initial }: { initial: GuideLocation }) {
  const [location, setLocation] = useState(initial);
  useEffect(() => {
    window.history.replaceState(window.history.state, "", guideWindowUrl(window.location.href, location.topic, location.step));
    document.title = "Quick guide · HK-ELE Teacher";
  }, [location]);
  return <View style={{ flex: 1 }}><TeacherHelp standalone topic={location.topic} stepIndex={location.step}
    onStepChange={step => setLocation(current => ({ ...current, step }))}
    onTopicChange={(topic, step = 0) => setLocation({ topic, step })}
    onClose={() => setLocation({ topic: "browse", step: 0 })} returnFocusLabel="" /></View>;
}
