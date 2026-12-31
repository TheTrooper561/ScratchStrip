Object.assign(document.body.style, {
  backgroundColor: "#1e1e1e",
  color: "#c8c8c8",
  fontFamily: "helvetica",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  height: "100vh",
  margin: "0"
});

const fileInput = document.createElement("input");
fileInput.type = "file";
fileInput.accept = ".json,application/json";
fileInput.hidden = true;

const remakeBtn = document.createElement("button");
remakeBtn.textContent = "Remake uploaded file as an .sb3";

Object.assign(remakeBtn.style, {
  backgroundColor: "#4682b4",
  color: "white",
  border: "none",
  borderRadius: "8px",
  padding: "16px 32px",
  fontSize: "18px",
  cursor: "pointer"
});

remakeBtn.addEventListener("mouseenter", () => {
  remakeBtn.style.backgroundColor = "#64a0d2";
});

remakeBtn.addEventListener("mouseleave", () => {
  remakeBtn.style.backgroundColor = "#4682b4";
});

const statusText = document.createElement("p");
statusText.textContent = "Choose an extracted .json file.";
Object.assign(statusText.style, {
  marginTop: "20px",
  fontSize: "14px",
  maxWidth: "500px",
  textAlign: "center",
  color: "#64dc64"
});

document.body.append(fileInput, undoBtn, statusText);

undoBtn.addEventListener("click", () => {
  fileInput.value = "";
  fileInput.click();
});

const crcTable = (() => {
  const table = new Uint32Array(256);

  for (let n = 0; n < 256; n++) {
    let c = n;

    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }

    table[n] = c >>> 0;
  }

  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function createZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const [name, content] of files) {
    const nameBytes = encoder.encode(name);
    const contentBytes =
      typeof content === "string" ? encoder.encode(content) : content;
    const checksum = crc32(contentBytes);

    const localHeader = new Uint8Array(30);
    const localView = new DataView(localHeader.buffer);

    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, contentBytes.length, true);
    localView.setUint32(22, contentBytes.length, true);
    localView.setUint16(26, nameBytes.length, true);
    localView.setUint16(28, 0, true);

    localParts.push(localHeader, nameBytes, contentBytes);

    const centralHeader = new Uint8Array(46);
    const centralView = new DataView(centralHeader.buffer);

    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, contentBytes.length, true);
    centralView.setUint32(24, contentBytes.length, true);
    centralView.setUint16(28, nameBytes.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, offset, true);

    centralParts.push(centralHeader, nameBytes);
    offset += 30 + nameBytes.length + contentBytes.length;
  }

  const centralSize = centralParts.reduce(
    (size, part) => size + part.length,
    0
  );

  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);

  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  endView.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, end], {
    type: "application/zip"
  });
}

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  statusText.textContent = "Rebuilding...";
  statusText.style.color = "#ffd700";

  try {
    const jsonText = await file.text();
    const project = JSON.parse(jsonText);

    if (!project || typeof project !== "object") {
      throw new Error("The selected file does not contain a JSON object.");
    }

    const sb3Blob = createZip([
      ["project.json", JSON.stringify(project)]
    ]);

    const downloadUrl = URL.createObjectURL(sb3Blob);
    const outputName = file.name.replace(/\.json$/i, "") + ".sb3";

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = outputName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);

    statusText.textContent = `Saved to Downloads: ${outputName}`;
    statusText.style.color = "#64dc64";
  } catch (error) {
    const message = String(error?.message || error)
      .replace(/\n/g, " ")
      .slice(0, 100);

    statusText.textContent = `Failed: ${message}`;
    statusText.style.color = "#ff6464";
  }
});
