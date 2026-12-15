import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const id = readdirSync("/input")[0].replace(/\.in$/, "");
const rows = JSON.parse(readFileSync("/input/" + id + ".in", "utf8"));

const colIndex = Object.create(null);
const colNames = [];
const cellCol = [];
const cellVal = [];
const rowStart = [];

function walk(obj, prefix) {
  for (const k in obj) {
    const v = obj[k];
    const name = prefix === "" ? k : prefix + "." + k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      walk(v, name);
    } else {
      let idx = colIndex[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIndex[name] = idx;
        colNames.push(name);
      }
      cellCol.push(idx);
      cellVal.push(
        v === null ? "" : typeof v === "string" ? v : Array.isArray(v) ? JSON.stringify(v) : String(v)
      );
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  rowStart.push(cellCol.length);
  walk(rows[r], "");
}
rowStart.push(cellCol.length);

const sortedNames = colNames.slice().sort();
const remap = new Int32Array(colNames.length);
for (let i = 0; i < sortedNames.length; i++) remap[colIndex[sortedNames[i]]] = i;

const NEED_QUOTE = /[",\n\r]/;
function field(s) {
  if (!NEED_QUOTE.test(s)) return s;
  return '"' + (s.includes('"') ? s.replaceAll('"', '""') : s) + '"';
}

const ncols = colNames.length;
const lines = new Array(rows.length + 1);
lines[0] = sortedNames.map(field).join(",");
for (let r = 0; r < rows.length; r++) {
  const start = rowStart[r];
  const end = rowStart[r + 1];
  if ((end - start) * 6 < ncols) {
    // Sparse row: sort its few cells by column and splice in comma runs
    // instead of filling an array as wide as the whole table.
    const pairs = [];
    for (let c = start; c < end; c++) pairs.push([remap[cellCol[c]], field(cellVal[c])]);
    pairs.sort((a, b) => a[0] - b[0]);
    let line = "";
    let pos = 0;
    for (const [p, text] of pairs) {
      line += ",".repeat(p - pos + (pos > 0 ? 1 : 0)) + text;
      pos = p + 1;
    }
    lines[r + 1] = pairs.length === 0 ? ",".repeat(ncols - 1) : line + ",".repeat(ncols - pos);
  } else {
    const cells = new Array(ncols).fill("");
    for (let c = start; c < end; c++) {
      cells[remap[cellCol[c]]] = field(cellVal[c]);
    }
    lines[r + 1] = cells.join(",");
  }
}
writeFileSync("/output/" + id + ".out", lines.join("\n") + "\n");
