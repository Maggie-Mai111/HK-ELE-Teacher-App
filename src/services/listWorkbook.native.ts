import { CryptoDigestAlgorithm, digest } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import lists from "../config/listDownloads.json";
import type {WorkbookDownloadRelease} from "./fullDatabaseWorkbookContract";
import type {WordView} from "./wordView";
import { verifyWorkbookDownload } from "./fullDatabaseWorkbookContract";

export async function downloadListWorkbook(currentDataVersion: string, view:WordView, target:"90"|"95"|"98", isCurrent:()=>boolean=()=>true): Promise<void> {
  const entry=(lists.exports as Record<string,Omit<WorkbookDownloadRelease,"dataVersion"|"wordOriginsVersion"|"workbookVersion">>)[`${view}-${target}`];
  if(!entry)throw new Error("This list is unavailable. Please reload.");
  const release={...entry,dataVersion:lists.dataVersion,wordOriginsVersion:"2026-11-05-word-origins-v1",workbookVersion:"2026-11-29-98-interface-v1"};
  const response = await fetch(
    `https://maggie-mai111.github.io/HK-ELE-Teacher-App/${release.assetPath}`,
  );
  if (!response.ok) throw new Error("Connect to the internet to download the file.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  await verifyWorkbookDownload(bytes, release, currentDataVersion, async (value) => {
    const result = new Uint8Array(await digest(CryptoDigestAlgorithm.SHA256, value.buffer));
    return [...result].map((n) => n.toString(16).padStart(2, "0")).join("");
  });
  if(!isCurrent())return;
  const file = new File(Paths.cache, release.filename);
  file.create({ overwrite: true });
  file.write(bytes);
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("Sharing is unavailable on this device.");
  await Sharing.shareAsync(file.uri, {
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    dialogTitle: "Save word list",
  });
}
