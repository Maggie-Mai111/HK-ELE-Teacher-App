import { Platform, type View } from "react-native";

/** Restore the reader after the modal's own focus-restoration animation has finished. */
export function choiceReturnPosition(trigger: View | null | undefined): () => void {
  if (Platform.OS !== "web") return () => trigger?.focus();
  const element = trigger as unknown as HTMLElement | null;
  const positions: {element: HTMLElement; top: number; left: number}[] = [];
  for (let parent = element?.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight || parent.scrollWidth > parent.clientWidth)
      positions.push({element: parent, top: parent.scrollTop, left: parent.scrollLeft});
  }
  return () => {
    for (const saved of positions) {saved.element.scrollTop = saved.top; saved.element.scrollLeft = saved.left;}
    element?.focus({preventScroll: true});
  };
}
