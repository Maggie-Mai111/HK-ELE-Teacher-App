import { useEffect, useRef } from "react";
import { Modal, Platform, type ModalProps } from "react-native";
import { browserNavigation } from "../services/browserNavigation";

// Back closes the top sheet/guide first. Native Modal retains its own back handling.
export function AppModal(props: ModalProps) {
  const close = useRef(props.onRequestClose);
  close.current = props.onRequestClose;
  useEffect(() => {
    if (Platform.OS !== "web" || props.visible === false) return;
    let release: (() => void) | undefined;
    const timer = setTimeout(() => {
      release = browserNavigation()?.openLayer(() => close.current?.({} as never));
    }, 0);
    return () => { clearTimeout(timer); release?.(); };
  }, [props.visible]);
  return <Modal {...props} />;
}
