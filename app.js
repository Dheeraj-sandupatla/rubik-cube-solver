const FACE_ORDER = ["U", "R", "F", "D", "L", "B"];

const FACES = {
  U: { label: "Up", expectedColor: "white" },
  R: { label: "Right", expectedColor: "red" },
  F: { label: "Front", expectedColor: "green" },
  D: { label: "Down", expectedColor: "yellow" },
  L: { label: "Left", expectedColor: "orange" },
  B: { label: "Back", expectedColor: "blue" },
};

const COLOR_ORDER = ["white", "yellow", "red", "orange", "blue", "green"];

const COLOR_INFO = {
  white: { label: "White", hex: "#f7f7f2", rgb: [247, 247, 242] },
  yellow: { label: "Yellow", hex: "#ffd54a", rgb: [255, 213, 74] },
  red: { label: "Red", hex: "#ef4f3e", rgb: [239, 79, 62] },
  orange: { label: "Orange", hex: "#f58a2a", rgb: [245, 138, 42] },
  blue: { label: "Blue", hex: "#2563eb", rgb: [37, 99, 235] },
  green: { label: "Green", hex: "#16a34a", rgb: [22, 163, 74] },
};

const MOVE_HELP = {
  U: "Turn the upper face clockwise.",
  "U'": "Turn the upper face counterclockwise.",
  U2: "Turn the upper face twice.",
  R: "Turn the right face clockwise.",
  "R'": "Turn the right face counterclockwise.",
  R2: "Turn the right face twice.",
  F: "Turn the front face clockwise.",
  "F'": "Turn the front face counterclockwise.",
  F2: "Turn the front face twice.",
  D: "Turn the down face clockwise.",
  "D'": "Turn the down face counterclockwise.",
  D2: "Turn the down face twice.",
  L: "Turn the left face clockwise.",
  "L'": "Turn the left face counterclockwise.",
  L2: "Turn the left face twice.",
  B: "Turn the back face clockwise.",
  "B'": "Turn the back face counterclockwise.",
  B2: "Turn the back face twice.",
};

const state = {
  activeFace: "U",
  stream: null,
  editingSticker: null,
  solutionMoves: [],
  currentMoveIndex: 0,
  hasSolutionResult: false,
  faces: Object.fromEntries(
    FACE_ORDER.map((face) => [
      face,
      {
        colors: Array(9).fill(FACES[face].expectedColor),
        captured: false,
      },
    ])
  ),
};

const faceSelect = document.querySelector("#face-select");
const activeFacePill = document.querySelector("#active-face-pill");
const startCameraButton = document.querySelector("#start-camera-button");
const captureButton = document.querySelector("#capture-button");
const imageUpload = document.querySelector("#image-upload");
const video = document.querySelector("#camera-feed");
const canvas = document.querySelector("#capture-canvas");
const palette = document.querySelector("#palette");
const faceGridList = document.querySelector("#face-grid-list");
const solveButton = document.querySelector("#solve-button");
const statusMessage = document.querySelector("#status-message");
const solutionEmpty = document.querySelector("#solution-empty");
const solutionContent = document.querySelector("#solution-content");
const currentMove = document.querySelector("#current-move");
const progressCopy = document.querySelector("#progress-copy");
const moveHelp = document.querySelector("#move-help");
const prevStepButton = document.querySelector("#prev-step-button");
const nextStepButton = document.querySelector("#next-step-button");
const solutionList = document.querySelector("#solution-list");

function init() {
  renderFaceSelect();
  renderPalette();
  renderFaceCards();
  attachEvents();
  updateActiveFace("U");
  setStatus("Start by scanning the U face or uploading a face photo.");
}

function attachEvents() {
  faceSelect.addEventListener("change", (event) => {
    updateActiveFace(event.target.value);
  });

  startCameraButton.addEventListener("click", startCamera);
  captureButton.addEventListener("click", captureCurrentFrame);
  imageUpload.addEventListener("change", handleImageUpload);
  solveButton.addEventListener("click", solveCube);
  prevStepButton.addEventListener("click", () => moveStep(-1));
  nextStepButton.addEventListener("click", () => moveStep(1));
}

function renderFaceSelect() {
  faceSelect.innerHTML = FACE_ORDER.map((face) => {
    const info = FACES[face];
    return `<option value="${face}">${face} - ${info.label}</option>`;
  }).join("");
}

function renderPalette() {
  palette.innerHTML = COLOR_ORDER.map(
    (color) => `
      <button
        class="palette-chip"
        data-color-choice="${color}"
        type="button"
      >
        <span class="chip-swatch" style="background:${COLOR_INFO[color].hex}"></span>
        ${COLOR_INFO[color].label}
      </button>
    `
  ).join("");

  palette.addEventListener("click", (event) => {
    const button = event.target.closest("[data-color-choice]");
    if (!button || !state.editingSticker) {
      return;
    }

    const { face, index } = state.editingSticker;
    state.faces[face].colors[index] = button.dataset.colorChoice;
    state.faces[face].captured = true;
    renderFaceCards();
    setStatus(`Updated ${face} sticker ${index + 1}.`);
  });
}

function renderFaceCards() {
  faceGridList.innerHTML = FACE_ORDER.map((face) => {
    const faceState = state.faces[face];
    return `
      <article class="face-card">
        <h3>${face} face</h3>
        <p>${faceState.captured ? "Captured and editable." : "Waiting for capture."}</p>
        <div class="face-grid" data-face-grid="${face}">
          ${faceState.colors
            .map(
              (color, index) => `
                <button
                  type="button"
                  class="sticker ${isActiveSticker(face, index) ? "active-edit" : ""}"
                  data-face="${face}"
                  data-index="${index}"
                  style="background:${COLOR_INFO[color].hex}"
                  aria-label="${face} sticker ${index + 1} ${COLOR_INFO[color].label}"
                ></button>
              `
            )
            .join("")}
        </div>
      </article>
    `;
  }).join("");

  faceGridList.querySelectorAll(".sticker").forEach((stickerButton) => {
    stickerButton.addEventListener("click", () => {
      state.editingSticker = {
        face: stickerButton.dataset.face,
        index: Number(stickerButton.dataset.index),
      };
      renderFaceCards();
      setStatus("Choose a color from the palette to correct this sticker.");
    });
  });
}

function updateActiveFace(face) {
  state.activeFace = face;
  faceSelect.value = face;
  activeFacePill.textContent = `Face: ${face}`;
}

async function startCamera() {
  try {
    stopCamera();
    state.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment",
        width: { ideal: 1280 },
        height: { ideal: 1280 },
      },
    });
    video.srcObject = state.stream;
    await video.play();
    setStatus("Camera is live. Line up the current face inside the grid.");
  } catch (error) {
    setStatus(`Unable to start camera: ${error.message}`);
  }
}

function stopCamera() {
  if (!state.stream) {
    return;
  }

  state.stream.getTracks().forEach((track) => track.stop());
  state.stream = null;
}

function captureCurrentFrame() {
  if (!video.videoWidth || !video.videoHeight) {
    setStatus("Start the camera first, or use image upload.");
    return;
  }

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  applyDetectedFace(canvas);
}

function handleImageUpload(event) {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  const image = new Image();
  image.onload = () => {
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    applyDetectedFace(canvas);
    URL.revokeObjectURL(image.src);
  };
  image.src = URL.createObjectURL(file);
  event.target.value = "";
}

function applyDetectedFace(sourceCanvas) {
  const capturedFace = state.activeFace;
  const colors = sampleFaceColors(sourceCanvas).map(rgbToCubeColor);
  state.faces[capturedFace].colors = colors;
  state.faces[capturedFace].captured = true;
  state.editingSticker = null;
  renderFaceCards();
  advanceToNextFace();
  setStatus(`Captured ${capturedFace} face. Review the colors, then continue.`);
}

function sampleFaceColors(sourceCanvas) {
  const context = sourceCanvas.getContext("2d");
  const xStart = Math.floor(sourceCanvas.width * 0.18);
  const yStart = Math.floor(sourceCanvas.height * 0.18);
  const size = Math.floor(Math.min(sourceCanvas.width, sourceCanvas.height) * 0.64);
  const cell = size / 3;
  const faceColors = [];

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const x = Math.floor(xStart + (col + 0.5) * cell);
      const y = Math.floor(yStart + (row + 0.5) * cell);
      const sample = context.getImageData(x, y, 1, 1).data;
      faceColors.push([sample[0], sample[1], sample[2]]);
    }
  }

  return faceColors;
}

function rgbToCubeColor(rgb) {
  let bestColor = "white";
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const color of COLOR_ORDER) {
    const [r, g, b] = COLOR_INFO[color].rgb;
    const distance =
      (rgb[0] - r) ** 2 +
      (rgb[1] - g) ** 2 +
      (rgb[2] - b) ** 2;

    if (distance < bestDistance) {
      bestDistance = distance;
      bestColor = color;
    }
  }

  return bestColor;
}

function advanceToNextFace() {
  const currentIndex = FACE_ORDER.indexOf(state.activeFace);
  const nextFace = FACE_ORDER[currentIndex + 1];
  if (nextFace) {
    updateActiveFace(nextFace);
  }
}

function solveCube() {
  try {
    validateFacesReady();

    if (!window.Cube) {
      throw new Error("Solver library is still loading. Wait a second and try again.");
    }

    const stateString = buildCubeStateString();
    window.Cube.initSolver();
    const cube = window.Cube.fromString(stateString);
    const solution = cube.solve();
    const moves = solution.trim().split(/\s+/).filter(Boolean);

    state.solutionMoves = moves;
    state.currentMoveIndex = 0;
    state.hasSolutionResult = true;
    renderSolution();
    setStatus(
      moves.length === 0
        ? "The cube is already solved."
        : `Solution generated in ${moves.length} moves.`
    );
  } catch (error) {
    setStatus(error.message);
  }
}

function validateFacesReady() {
  for (const face of FACE_ORDER) {
    if (!state.faces[face].captured) {
      throw new Error(`Capture or fill the ${face} face before solving.`);
    }
  }

  const allColors = FACE_ORDER.flatMap((face) => state.faces[face].colors);
  for (const color of COLOR_ORDER) {
    const count = allColors.filter((value) => value === color).length;
    if (count !== 9) {
      throw new Error(
        `${COLOR_INFO[color].label} appears ${count} times. Each cube color must appear exactly 9 times.`
      );
    }
  }

  const centerColors = FACE_ORDER.map((face) => state.faces[face].colors[4]);
  const uniqueCenters = new Set(centerColors);
  if (uniqueCenters.size !== 6) {
    throw new Error("Each face center must have a different color. Check the middle stickers.");
  }
}

function buildCubeStateString() {
  const colorToFace = Object.fromEntries(
    FACE_ORDER.map((face) => [state.faces[face].colors[4], face])
  );

  const mapped = FACE_ORDER.flatMap((face) =>
    state.faces[face].colors.map((color) => colorToFace[color])
  );

  if (mapped.some((value) => !value)) {
    throw new Error("At least one sticker color does not match any face center.");
  }

  return mapped.join("");
}

function renderSolution() {
  const hasSolution = state.hasSolutionResult;
  const hasMoves = state.solutionMoves.length > 0;
  solutionEmpty.classList.toggle("hidden", hasSolution);
  solutionContent.classList.toggle("hidden", !hasSolution);

  if (!hasSolution) {
    return;
  }

  if (!hasMoves) {
    currentMove.textContent = "Solved";
    progressCopy.textContent = "0 / 0";
    moveHelp.textContent = "No moves needed. The cube is already solved.";
    prevStepButton.disabled = true;
    nextStepButton.disabled = true;
    solutionList.innerHTML = "<li class=\"current-step\">Cube is already solved.</li>";
    return;
  }

  const move = state.solutionMoves[state.currentMoveIndex];
  currentMove.textContent = move;
  progressCopy.textContent = `${state.currentMoveIndex + 1} / ${state.solutionMoves.length}`;
  moveHelp.textContent = MOVE_HELP[move] || "Turn the face shown by this move.";
  prevStepButton.disabled = state.currentMoveIndex === 0;
  nextStepButton.disabled = state.currentMoveIndex === state.solutionMoves.length - 1;

  solutionList.innerHTML = state.solutionMoves
    .map(
      (item, index) => `
        <li class="${index === state.currentMoveIndex ? "current-step" : ""}">
          ${index + 1}. ${item} - ${MOVE_HELP[item] || "Turn the face shown by this move."}
        </li>
      `
    )
    .join("");
}

function moveStep(delta) {
  const nextIndex = state.currentMoveIndex + delta;
  if (nextIndex < 0 || nextIndex >= state.solutionMoves.length) {
    return;
  }

  state.currentMoveIndex = nextIndex;
  renderSolution();
}

function setStatus(message) {
  statusMessage.textContent = message;
}

function isActiveSticker(face, index) {
  return (
    state.editingSticker &&
    state.editingSticker.face === face &&
    state.editingSticker.index === index
  );
}

window.addEventListener("beforeunload", stopCamera);
window.addEventListener("DOMContentLoaded", init);
