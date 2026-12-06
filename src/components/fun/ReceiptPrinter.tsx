import "./receipt.css";

interface Props {
  status?: "idle" | "ready" | "thinking" | "done" | "error";
  candidate?: string;
  verdict?: string;
}

export default function ReceiptPrinter({ status = "idle", candidate, verdict }: Props) {
  const label = { idle: "Awaiting input", ready: "Ready to review", thinking: "Reviewing", done: "Review complete", error: "Review interrupted" }[status];
  return (
    <div className="receipt-printer" data-status={status} aria-hidden="true">
      <div className="printer-case"><i className="printer-light" /><i className="printer-vent" /></div>
      <div className="printer-feed">
        <div className="printer-paper" key={status === "done" ? "printed" : "form"}>
          <div className="receipt-brand">Jev<span>✳</span></div>
          <div className="receipt-rule" />
          <p className="receipt-subject">{candidate || "Résumé review"}</p>
          <p className="receipt-status">{verdict || (candidate ? label : "Verdict slip")}</p>
          <div className="receipt-barcode" />
        </div>
      </div>
    </div>
  );
}
