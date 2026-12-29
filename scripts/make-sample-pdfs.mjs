// Generates text-layer sample PDFs for the parser tests. All data is synthetic.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

const root = fileURLToPath(new URL("../", import.meta.url));
const samples = ["synlab-sample.txt", "axa-sample.txt", "gp-private-sample.txt"];

for (const name of samples) {
  const text = fs.readFileSync(path.join(root, "data/samples", name), "utf8");
  const doc = new PDFDocument({ size: "A4", margin: 42 });
  const out = fs.createWriteStream(path.join(root, "data/samples", name.replace(".txt", ".pdf")));
  doc.pipe(out);
  doc.font("Courier").fontSize(10.5).text(text);
  doc.end();
  await new Promise(resolve => out.on("finish", resolve));
  console.log("wrote", name.replace(".txt", ".pdf"));
}
