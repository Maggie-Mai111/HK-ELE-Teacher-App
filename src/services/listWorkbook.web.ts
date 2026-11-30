import {readInstalledData} from "./offline/offlineStorage.web";
import lists from "../config/listDownloads.json";
import type {WorkbookDownloadRelease} from "./fullDatabaseWorkbookContract";
import type {WordView} from "./wordView";
import { verifyWorkbookDownload } from "./fullDatabaseWorkbookContract";

export async function downloadListWorkbook(currentDataVersion: string, view:WordView, target:"90"|"95"|"98", isCurrent:()=>boolean=()=>true): Promise<void> {
  const entry=(lists.exports as Record<string,Omit<WorkbookDownloadRelease,"dataVersion"|"wordOriginsVersion"|"workbookVersion">>)[`${view}-${target}`];
  if(!entry)throw new Error("This list is unavailable. Please reload.");
  const release={...entry,dataVersion:lists.dataVersion,wordOriginsVersion:"2026-11-05-word-origins-v1",workbookVersion:"2026-11-29-98-interface-v1"};
  const path=`/HK-ELE-Teacher-App/${release.assetPath}`;
  const installed=await readInstalledData(path);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),20_000);
  let bytes:Uint8Array<ArrayBuffer>;
  try{
    const response=installed??await fetch(path,{cache:"force-cache",signal:controller.signal});
    if(!response.ok)throw new Error("Connect to the internet to download the file.");
    bytes=new Uint8Array(await response.arrayBuffer());
  }finally{clearTimeout(timer);}
  await verifyWorkbookDownload(bytes, release, currentDataVersion, async (value) => {
    const digest = await crypto.subtle.digest("SHA-256", value.buffer);
    return [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join("");
  });
  if(!isCurrent())return;
  const url = URL.createObjectURL(
    new Blob([bytes.buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = release.filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
