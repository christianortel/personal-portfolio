import { readRecords, replaceRecords } from "./saveStorage";
import { parseBackup, previewBackup } from "./saveValidation";

export {
  cityStorage,
  PendingImport,
  preferences,
  recoverImport,
  rememberSettings,
} from "./saveStorage";
export { InvalidSave, maxSaveBytes, parseBackup, previewBackup } from "./saveValidation";

function localFile(store: Storage) {
  return JSON.stringify({ version: 5, records: readRecords(store) });
}

export function previewLocal(store: Storage) {
  return previewBackup(localFile(store));
}

export function saveFile(store: Storage) {
  const raw = localFile(store);
  parseBackup(raw);
  return raw;
}
export function importFile(store: Storage, raw: string) {
  replaceRecords(store, parseBackup(raw));
}
