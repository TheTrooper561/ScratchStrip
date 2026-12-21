const jszipScript = document.createElement("script");
jszipScript.src = "https://cloudflare.com";
document.head.appendChild(jszipScript);

Object.assign(document.body.style, {
  backgroundColor: "#1e1e1e",
  color: "#c8c8c8",
  fontFamily: "sans-serif",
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
extractBtn.textContent = "Extract .sb3 JSON";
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
  extractBtn.style.backgroundColor = "#64a0d2";
});
extractBtn.addEventListener("mouseleave", () => {
  extractBtn.style.backgroundColor = "#4682b4";
});

const statusText = document.createElement("p");
statusText.textContent = "Click this button to extract your scratch project.";
Object.assign(statusText.style, {
  marginTop: "20px",
  fontSize: "14px",
  maxWidth: "500px",
  textAlign: "center"
});

document.body.append(fileInput, extractBtn, statusText);

extractBtn.addEventListener("click", () => {
  fileInput.value = "";
  fileInput.click();
});

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  if (typeof JSZip === "undefined") {
    statusText.textContent = "Loading unzip library, try again in a second.";
    statusText.style.color = "#ffd700";
    return;
  }

  statusText.textContent = "Extracting...";
  statusText.style.color = "#ffd700";

  try {
    const zip = await JSZip.loadAsync(file);
    const projectFile = zip.file("project.json");

    if (!projectFile) {
      statusText.textContent = "Error: No project.json found inside this .sb3 file.";
      statusText.style.color = "#ff6464";
      return;
    }

    const jsonBlob = await projectFile.async("blob");
    const downloadUrl = URL.createObjectURL(jsonBlob);
    const outputName = file.name.replace(/\.sb3$/i, "") + ".json";

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = outputName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);

    statusText.textContent = `Saved to Downloads: ${outputName}`;
    statusText.style.color = "#64dc64";
  } catch (err) {
    const cleanError = String(err.message || err).replace(/\n/g, " ").slice(0, 60);
    statusText.textContent = `Failed: ${cleanError}`;
    statusText.style.color = "#ff6464";
  }
});
