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
fileInput.accept = ".sb3";
fileInput.hidden = true;

const extractBtn = document.createElement("button");
extractBtn.textContent = "Extract a .sb3 from your computer to its former .json state.";
extractBtn.disabled = true;

Object.assign(extractBtn.style, {
  backgroundColor: "#4682b4",
  color: "white",
  border: "none",
  borderRadius: "8px",
  padding: "16px 32px",
  fontSize: "18px",
  cursor: "pointer"
});

extractBtn.addEventListener("mouseenter", () => {
  if (!extractBtn.disabled) {
    extractBtn.style.backgroundColor = "#64a0d2";
  }
});

extractBtn.addEventListener("mouseleave", () => {
  extractBtn.style.backgroundColor = "#4682b4";
});

const statusText = document.createElement("p");
statusText.textContent = "Loading unzip support...";
Object.assign(statusText.style, {
  marginTop: "20px",
  fontSize: "14px",
  maxWidth: "500px",
  textAlign: "center"
});

document.body.append(fileInput, extractBtn, statusText);

const jszipScript = document.createElement("script");
jszipScript.src =
  "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";

jszipScript.onload = () => {
  extractBtn.disabled = false;
  statusText.textContent = "Choose a .sb3 file to extract.";
  statusText.style.color = "#64dc64";
};

jszipScript.onerror = () => {
  statusText.textContent =
    "Could not load unzip support. Check your internet connection and reload.";
  statusText.style.color = "#ff6464";
};

document.head.appendChild(jszipScript);

extractBtn.addEventListener("click", () => {
  fileInput.value = "";
  fileInput.click();
});

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  statusText.textContent = "Extracting...";
  statusText.style.color = "#ffd700";

  try {
    const zip = await JSZip.loadAsync(file);
    const projectFile = zip.file("project.json");

    if (!projectFile) {
      statusText.textContent =
        "Error: No project.json found inside this .sb3 file.";
      statusText.style.color = "#ff6464";
      return;
    }

    const jsonText = await projectFile.async("string");
    const jsonBlob = new Blob([jsonText], {
      type: "application/json"
    });
    const downloadUrl = URL.createObjectURL(jsonBlob);
    const outputName = file.name.replace(/\.sb3$/i, "") + ".json";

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
