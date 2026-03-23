let drawingLayer;

const state = {
  tool: 'brush',
  color: '#2563eb',
  background: '#ffffff',
  brushSize: 8,
  startX: 0,
  startY: 0,
  isDrawingShape: false,
  brushActive: false,
  history: [],
  future: [],
  maxHistory: 30,
  savedFrameForPreview: null,
};

const ui = {};

function setup() {
  const canvas = createCanvas(960, 560);
  canvas.parent('canvas-holder');

  drawingLayer = createGraphics(width, height);
  drawingLayer.clear();

  pixelDensity(1);
  drawingLayer.pixelDensity(1);
  noFill();

  cacheUI();
  bindUI();
  pushHistory();
  updateHelperText();
}

function draw() {
  background(state.background);
  drawGrid();
  image(drawingLayer, 0, 0);

  if (state.isDrawingShape && isMouseInsideCanvas()) {
    drawShapePreview();
  }

  noFill();
  stroke('#d8e4f2');
  strokeWeight(2);
  rect(1, 1, width - 2, height - 2, 16);
}

function drawGrid() {
  push();
  stroke('#f0f5fa');
  strokeWeight(1);
  for (let x = 40; x < width; x += 40) {
    line(x, 0, x, height);
  }
  for (let y = 40; y < height; y += 40) {
    line(0, y, width, y);
  }
  pop();
}

function mousePressed() {
  if (!isMouseInsideCanvas()) return;

  state.startX = mouseX;
  state.startY = mouseY;

  if (state.tool === 'brush' || state.tool === 'eraser') {
    state.brushActive = true;
    drawBrushStroke(mouseX, mouseY, pmouseX || mouseX, pmouseY || mouseY);
  } else if (state.tool === 'line' || state.tool === 'rect' || state.tool === 'circle') {
    state.isDrawingShape = true;
  } else if (state.tool === 'fill') {
    state.background = state.color;
    pushHistory();
  }
}

function mouseDragged() {
  if (!isMouseInsideCanvas()) return;
  if (state.tool === 'brush' || state.tool === 'eraser') {
    if (!state.brushActive) return;
    drawBrushStroke(mouseX, mouseY, pmouseX, pmouseY);
  }
}

function mouseReleased() {
  if (state.brushActive) {
    state.brushActive = false;
    pushHistory();
  }

  if (state.isDrawingShape) {
    commitShape();
    state.isDrawingShape = false;
    pushHistory();
  }
}

function drawBrushStroke(x1, y1, x2, y2) {
  drawingLayer.push();
  drawingLayer.strokeWeight(state.brushSize);
  drawingLayer.strokeCap(ROUND);
  drawingLayer.strokeJoin(ROUND);

  if (state.tool === 'eraser') {
    drawingLayer.erase();
    drawingLayer.line(x1, y1, x2, y2);
    drawingLayer.noErase();
  } else {
    drawingLayer.stroke(state.color);
    drawingLayer.line(x1, y1, x2, y2);
  }
  drawingLayer.pop();
}

function drawShapePreview() {
  push();
  stroke(state.color);
  strokeWeight(state.brushSize / 2 + 1);
  noFill();
  if (state.tool === 'line') {
    line(state.startX, state.startY, mouseX, mouseY);
  } else if (state.tool === 'rect') {
    rectMode(CORNERS);
    rect(state.startX, state.startY, mouseX, mouseY, 14);
  } else if (state.tool === 'circle') {
    ellipseMode(CORNERS);
    ellipse(state.startX, state.startY, mouseX, mouseY);
  }
  pop();
}

function commitShape() {
  drawingLayer.push();
  drawingLayer.stroke(state.color);
  drawingLayer.strokeWeight(state.brushSize / 2 + 1);
  drawingLayer.noFill();

  if (state.tool === 'line') {
    drawingLayer.line(state.startX, state.startY, mouseX, mouseY);
  } else if (state.tool === 'rect') {
    drawingLayer.rectMode(CORNERS);
    drawingLayer.rect(state.startX, state.startY, mouseX, mouseY, 14);
  } else if (state.tool === 'circle') {
    drawingLayer.ellipseMode(CORNERS);
    drawingLayer.ellipse(state.startX, state.startY, mouseX, mouseY);
  }

  drawingLayer.pop();
}

function cacheUI() {
  ui.toolButtons = document.querySelectorAll('.tool-btn');
  ui.swatches = document.querySelectorAll('.swatch');
  ui.brushSize = document.getElementById('brush-size');
  ui.sizeValue = document.getElementById('size-value');
  ui.colorPicker = document.getElementById('color-picker');
  ui.hexValue = document.getElementById('hex-value');
  ui.currentColor = document.getElementById('current-color');
  ui.currentTool = document.getElementById('current-tool');
  ui.helperText = document.getElementById('helper-text');
  ui.undo = document.getElementById('undo-btn');
  ui.redo = document.getElementById('redo-btn');
  ui.clear = document.getElementById('clear-btn');
  ui.save = document.getElementById('save-btn');
}

function bindUI() {
  ui.toolButtons.forEach((button) => {
    button.addEventListener('click', () => setTool(button.dataset.tool));
  });

  ui.swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => setColor(swatch.dataset.color, swatch));
  });

  ui.colorPicker.addEventListener('input', (event) => {
    setColor(event.target.value);
  });

  ui.brushSize.addEventListener('input', (event) => {
    state.brushSize = Number(event.target.value);
    ui.sizeValue.textContent = `${state.brushSize} px`;
  });

  ui.undo.addEventListener('click', undoStep);
  ui.redo.addEventListener('click', redoStep);
  ui.clear.addEventListener('click', clearCanvas);
  ui.save.addEventListener('click', () => saveCanvas('colorflow-artwork', 'png'));
}

function setTool(toolName) {
  state.tool = toolName;
  ui.toolButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.tool === toolName);
  });
  updateHelperText();
}

function setColor(hex, sourceSwatch = null) {
  state.color = hex;
  ui.colorPicker.value = hex;
  ui.hexValue.textContent = hex;
  ui.currentColor.style.background = hex;

  ui.swatches.forEach((swatch) => {
    swatch.classList.toggle('active', sourceSwatch ? swatch === sourceSwatch : swatch.dataset.color === hex);
  });
}

function updateHelperText() {
  const labels = {
    brush: 'Brush',
    eraser: 'Eraser',
    line: 'Line',
    rect: 'Rectangle',
    circle: 'Circle',
    fill: 'Fill background',
  };

  const help = {
    brush: 'Hold and drag to sketch freehand strokes.',
    eraser: 'Drag on the canvas to erase parts of the drawing.',
    line: 'Click, drag and release to place a straight line.',
    rect: 'Click, drag and release to place a rectangle.',
    circle: 'Click, drag and release to place an ellipse.',
    fill: 'Click once on the canvas to recolor the background.',
  };

  ui.currentTool.textContent = labels[state.tool];
  ui.helperText.textContent = help[state.tool];
}

function clearCanvas() {
  drawingLayer.clear();
  state.background = '#ffffff';
  pushHistory();
}

function pushHistory() {
  const snapshot = {
    background: state.background,
    image: drawingLayer.get(),
  };

  state.history.push(snapshot);
  if (state.history.length > state.maxHistory) {
    state.history.shift();
  }
  state.future = [];
}

function restoreSnapshot(snapshot) {
  state.background = snapshot.background;
  drawingLayer.clear();
  drawingLayer.image(snapshot.image, 0, 0);
}

function undoStep() {
  if (state.history.length <= 1) return;
  const current = state.history.pop();
  state.future.push({
    background: current.background,
    image: current.image,
  });
  const previous = state.history[state.history.length - 1];
  restoreSnapshot(previous);
}

function redoStep() {
  if (!state.future.length) return;
  const snapshot = state.future.pop();
  restoreSnapshot(snapshot);
  state.history.push({
    background: snapshot.background,
    image: drawingLayer.get(),
  });
}

function keyPressed() {
  const keyMap = {
    b: 'brush',
    e: 'eraser',
    l: 'line',
    r: 'rect',
    o: 'circle',
    f: 'fill',
  };

  const lower = key.toLowerCase();

  if (keyMap[lower]) {
    setTool(keyMap[lower]);
  } else if (lower === 'u') {
    undoStep();
  } else if (lower === 'y') {
    redoStep();
  } else if (lower === 'p') {
    saveCanvas('colorflow-artwork', 'png');
  }
}

function isMouseInsideCanvas() {
  return mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
}
