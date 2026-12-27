import { getDocumentAsync } from "expo-document-picker";
import { Directory, File, FileMode, Paths } from "expo-file-system";
import {
  encodeBackup,
  parseBackup,
  maxBackupBytes,
  validateBackupFile,
  type Preferences,
} from "../domain/backup";

function backupDocument(data: Preferences) {
  const now = new Date();
  const text = encodeBackup(data, now);
  const stamp = [
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join("");
  const name = "Khushu-" + stamp.slice(0, 8) + "-" + stamp.slice(8) + ".json";
  return { name, text };
}

async function writeVerified(file: File, text: string) {
  await file.write(text);
  if ((await file.text()) !== text) throw Error("Backup verification failed");
}

export async function shareBackup(data: Preferences) {
  const sharing = await import("expo-sharing");
  if (!(await sharing.isAvailableAsync())) throw Error("Sharing unavailable");
  const { name, text } = backupDocument(data);
  const folder = new Directory(Paths.cache, "khushu-shares");
  folder.create({ idempotent: true });
  // A receiving app may still be reading after Android closes the chooser.
  const cutoff = Date.now() - 86400000;
  for (const item of folder.list()) {
    if (
      item instanceof File &&
      item.modificationTime &&
      item.modificationTime < cutoff
    )
      item.delete();
  }
  const file = new File(folder, name);
  file.create();
  await writeVerified(file, text);
  await sharing.shareAsync(file.uri, {
    mimeType: "application/json",
    UTI: "public.json",
    dialogTitle: "Share Khushu settings",
  });
}

export async function exportBackup(data: Preferences) {
  const { name, text } = backupDocument(data);
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (error instanceof Error && /cancel/i.test(error.message)) return;
    throw error;
  }
  const file = folder.createFile(name, "application/json");
  await writeVerified(file, text);
  return name;
}

export async function importBackup() {
  const pick = await getDocumentAsync({
    type: "application/json",
    multiple: false,
    copyToCacheDirectory: false,
  });
  if (pick.canceled) return;
  const asset = pick.assets[0];
  if (!asset || pick.assets.length !== 1) throw Error("Select one backup");
  const file = new File(asset.uri);
  const size = asset.size ?? file.size;
  validateBackupFile(asset.name, size, asset.mimeType);
  // Bound the read even if a document provider reports an incorrect length.
  const handle = file.open(FileMode.ReadOnly);
  try {
    const bytes = await handle.readBytes(maxBackupBytes + 1);
    if (bytes.length !== size || (await handle.readBytes(1)).length)
      throw Error("Unexpected backup length");
    return parseBackup(new TextDecoder().decode(bytes));
  } finally {
    handle.close();
  }
}
