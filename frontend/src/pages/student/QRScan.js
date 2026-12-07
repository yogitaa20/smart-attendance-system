import React, { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { scanQr } from "../../services/attendanceService";
import { Alert, PageHeader } from "../../components/ui";
import { errMsg } from "../../utils/format";

const READER_ID = "qr-reader";

function QRScan() {
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [result, setResult] = useState(null);
  const scannerRef = useRef(null);
  const busyRef = useRef(false);

  const submit = useCallback(async (code) => {
    if (busyRef.current) return; // ignore repeated camera reads of the same code
    busyRef.current = true;
    setBusy(true);
    setResult(null);
    try {
      const res = await scanQr(code.trim());
      setResult(res);
      setMsg({ type: "success", text: res.message });
      setManual("");
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  // start / stop the camera
  useEffect(() => {
    if (!scanning) return undefined;
    const scanner = new Html5Qrcode(READER_ID);
    scannerRef.current = scanner;
    const started = scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          setScanning(false); // stop the camera after the first code
          submit(decodedText);
        },
        () => {} // "no QR in this frame" – ignore
      )
      .catch((err) => {
        setScanning(false);
        setMsg({
          type: "error",
          text: "Could not open the camera. Allow camera access in your browser (it needs HTTPS or localhost), or type the code below.",
        });
        console.warn("Camera error:", err);
      });

    return () => {
      started
        .then(() => scanner.stop())
        .then(() => scanner.clear())
        .catch(() => {});
    };
  }, [scanning, submit]);

  const startScan = () => {
    setMsg({ type: "", text: "" });
    setResult(null);
    setScanning(true);
  };

  return (
    <>
      <PageHeader title="Scan QR" subtitle="Scan the QR code shown by your faculty (or on the lab door) to mark your attendance." />
      <Alert type={msg.type} onClose={() => setMsg({ type: "", text: "" })}>{msg.text}</Alert>

      {result && (
        <div className="sa-panel" style={{ textAlign: "center" }}>
          <h2 style={{ color: result.status === "late" ? "#fbbf24" : "#4ade80" }}>
            {result.status === "late" ? "Marked late" : "You are marked present ✓"}
          </h2>
          <p className="sa-muted">{result.subject} · {result.lab}</p>
        </div>
      )}

      <div className="sa-panel" style={{ textAlign: "center" }}>
        {scanning ? (
          <>
            <div id={READER_ID} />
            <button className="sa-btn sa-btn-ghost" style={{ marginTop: 14 }} onClick={() => setScanning(false)}>Stop camera</button>
          </>
        ) : (
          <button className="sa-btn" onClick={startScan} disabled={busy}>{busy ? "Checking…" : "Open camera and scan"}</button>
        )}
      </div>

      <div className="sa-panel sa-narrow">
        <h2>Camera not working?</h2>
        <p className="sa-muted" style={{ marginBottom: 12 }}>Type or paste the code text shown under the QR (it starts with <code>SAS|</code>).</p>
        <form className="sa-form" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) submit(manual); }}>
          <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="SAS|S|12|abc…" maxLength={200} />
          <button className="sa-btn" disabled={busy || !manual.trim()}>Submit code</button>
        </form>
      </div>
    </>
  );
}

export default QRScan;
