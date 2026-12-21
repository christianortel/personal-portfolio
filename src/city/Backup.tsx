import { useRef, useState } from "react";
import { Download, Upload, X } from "lucide-react";
import {
  importFile,
  InvalidSave,
  maxSaveBytes,
  PendingImport,
  previewBackup,
  previewLocal,
  saveFile,
} from "./saveData";
import "./backup.css";

type Summary = ReturnType<typeof previewBackup>;
type Selection = { name: string; raw: string; incoming: Summary; local?: Summary };
const stages = {
  plan: "Planning",
  deliver: "Delivery",
  compare: "Compare",
  review: "Review",
  done: "Complete",
};
const rows = [
  ["wallet", "Coins available"],
  ["rooms", "Places visited"],
  ["puzzles", "Puzzles solved"],
  ["items", "Items owned"],
  ["fish", "Fish caught"],
  ["memories", "Resident memories"],
  ["festival", "Festival"],
] as const;

function Preview({ name, incoming, local }: Selection) {
  const value = (key: keyof Summary, save: Summary) =>
    key === "festival" ? stages[save.festival] : save[key].toLocaleString();
  return (
    <table className="backup-preview">
      <caption>
        V5 save preview: <bdi>{name}</bdi>
      </caption>
      <thead>
        <tr>
          <th scope="col">Progress</th>
          {local && <th scope="col">This browser</th>}
          <th scope="col">Selected file</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([key, title]) => (
          <tr key={key}>
            <th scope="row">{title}</th>
            {local && <td>{value(key, local)}</td>}
            <td>{value(key, incoming)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Backup() {
  const [file, setFile] = useState<Selection>();
  const [status, setStatus] = useState("");
  const request = useRef(0);
  async function choose(f?: File) {
    const id = ++request.current;
    setFile(undefined);
    setStatus("");
    if (!f) return;
    if (f.size > maxSaveBytes) return setStatus("This save exceeds the 2 MB limit.");
    setStatus("Checking save…");
    try {
      const raw = await f.text();
      if (id !== request.current) return;
      const incoming = previewBackup(raw);
      let local: Summary | undefined;
      try {
        local = previewLocal(localStorage);
      } catch (error) {
        if (error instanceof PendingImport) return setStatus(error.message);
        if (!(error instanceof InvalidSave))
          return setStatus("Browser storage is unavailable. Allow storage before importing.");
        // A fresh browser or a damaged local save can still accept a valid file.
      }
      setFile({ name: f.name, raw, incoming, local });
      setStatus(
        local ? "Preview ready. Nothing has changed." : "No readable local save to compare.",
      );
    } catch (error) {
      if (id === request.current)
        setStatus(
          error instanceof InvalidSave
            ? error.message
            : "Invalid save. Choose an unmodified V5 export.",
        );
    }
  }
  function replace() {
    if (!file) return;
    try {
      importFile(localStorage, file.raw);
    } catch (error) {
      if (error instanceof PendingImport) setFile(undefined);
      setStatus(
        error instanceof PendingImport
          ? error.message
          : "Import failed. Check browser storage and free space.",
      );
      return;
    }
    setFile(undefined);
    setStatus("Save replaced. Reload this page to continue.");
    location.reload();
  }
  function download() {
    try {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([saveFile(localStorage)], { type: "application/json" }),
      );
      link.download = "Ortel-City-" + new Date().toISOString().slice(0, 10) + ".json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      setStatus("Export requested. Keep your save private.");
    } catch (error) {
      setStatus(
        error instanceof PendingImport
          ? error.message
          : "No readable save available. Check browser storage.",
      );
    }
  }
  return (
    <>
      <h3>Local city save</h3>
      <p>
        Includes your wallet, inventory, fishing journal, race records, resident memories and
        preferences. Photos and temporary simulation history stay out of the file.
      </p>
      <button className="dispatch" onClick={download}>
        <Download size={18} /> Export save
      </button>
      <label className="station-row backup-choose">
        <Upload size={18} /> Choose a save
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            void choose(f);
          }}
        />
      </label>
      <p role="status">{status}</p>
      {file && (
        <>
          <Preview {...file} />
          <p>
            This replaces all city progress and settings in this browser, including records missing
            from the file. Export your current save first and close other city tabs.
          </p>
          <button className="dispatch" onClick={replace}>
            Replace local save and reload
          </button>
          <button className="station-row" onClick={() => void choose()}>
            <X size={18} /> Cancel import
          </button>
        </>
      )}
    </>
  );
}
