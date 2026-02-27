const DB_KEY = "wright_equation_db";
function loadDB() { 
    const saved = localStorage.getItem(DB_KEY); 
    if (saved) { 
        const bytes = Uint8Array.from(atob(saved), c => c.charCodeAt(0)); 
        db = new SQL.Database(bytes); 
    } 
    else { 
        db = new SQL.Database(); 
        db.run(`CREATE TABLE IF NOT EXISTS 
    canvas_states( 
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        image TEXT, 
        points TEXT 
    )`); 
    } 
} 
function persistDB() { 
    const data = db.export(); 
    const b64 = btoa(String.fromCharCode(...data)); 
    localStorage.setItem(DB_KEY, b64); 
} 
let db, SQL; 
initSqlJs({ 
    locateFile: file => 
    `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}` 
}).then(SQLLib => { 
        SQL = SQLLib; 
        loadDB(); 
        loadLastState(); 
    }); 
function saveToDB() { 
    if (!db) return; 
    db.run(` 
        INSERT INTO canvas_states (image, points) VALUES (?, ?)`, 
        [canvas.toDataURL(), JSON.stringify(points)] 
    ); 
    persistDB(); 
} 
function loadLastState() { 
    if (!db) return; 
    const res = db.exec(`SELECT image, points FROM canvas_states ORDER BY id DESC LIMIT 1`); 
    if (res.length > 0) { 
        const row = res[0].values[0]; 
        const img = new Image(); 
        img.src = row[0]; 
        img.onload = () => ctx.drawImage(img, 0, 0); 
        points = JSON.parse(row[1]); 
        history.push({ image: row[0], points: [...points] }); 
    } 
} 
let scale = 1; 
const GRID_SIZE = 40; 
function drawGrid() { 
    const w = canvas.width; 
    const h = canvas.height; 
    
    ctx.save(); 
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    
    ctx.strokeStyle = "#e0e0e0"; 
    ctx.lineWidth = 1 / scale; 
    
    for (let x = 0; x <= w / scale; x += GRID_SIZE) { 
        ctx.beginPath(); ctx.moveTo(x, 0); 
        ctx.lineTo(x, h / scale); 
        ctx.stroke(); 
    } 
    for (let y = 0; y <= h / scale; y += GRID_SIZE) { 
        ctx.beginPath(); 
        ctx.moveTo(0, y); 
        ctx.lineTo(w / scale, y); 
        ctx.stroke(); 
    } 
    ctx.restore(); 
} 
function drawAxes() { 
    ctx.save(); 
    
    ctx.setTransform(1, 0, 0, 1, 0, 0); 
    
    const w = canvas.width; 
    const h = canvas.height; 
    
    ctx.strokeStyle = "#555"; 
    ctx.lineWidth = 3; 
    
    ctx.beginPath(); 
    ctx.moveTo(0, h / 2); 
    ctx.lineTo(w, h / 2); 
    ctx.stroke(); 
    
    ctx.beginPath(); 
    ctx.moveTo(w / 2, 0); 
    ctx.lineTo(w / 2, h); 
    ctx.stroke(); 
    
    ctx.restore(); 
} 
const canvas = document.getElementById("drawCanvas"); 
const ctx = canvas.getContext("2d"); 
let tool = "freehand", color = "#000", drawing = false; 
let startX = 0, startY = 0; 
let controlX = 0, controlY = 0; 
let endX = 0, endY = 0; 
let history = [], redoStack = []; 
let points = []; 
let currentStroke = []; 
let isStrokeDirty = false; 
const gridCanvas = document.getElementById("gridCanvas");
const gctx = gridCanvas.getContext("2d");

function drawStaticGrid() {
  gctx.setTransform(1,0,0,1,0,0);
  gctx.clearRect(0,0,gridCanvas.width,gridCanvas.height);

  // grid
  for (let x=0; x<gridCanvas.width; x+=40) {
    gctx.beginPath();
    gctx.moveTo(x,0);
    gctx.lineTo(x,gridCanvas.height);
    gctx.strokeStyle="#e0e0e0";
    gctx.stroke();
  }

  for (let y=0; y<gridCanvas.height; y+=40) {
    gctx.beginPath();
    gctx.moveTo(0,y);
    gctx.lineTo(gridCanvas.width,y);
    gctx.stroke();
  }

  // axes
  gctx.strokeStyle="#555";
  gctx.lineWidth=3;
  gctx.beginPath();
  gctx.moveTo(0,gridCanvas.height/2);
  gctx.lineTo(gridCanvas.width,gridCanvas.height/2);
  gctx.stroke();

  gctx.beginPath();
  gctx.moveTo(gridCanvas.width/2,0);
  gctx.lineTo(gridCanvas.width/2,gridCanvas.height);
  gctx.stroke();
}

function previewRedraw() { 
    redraw(); 
} 
function resizeCanvas() { 
    canvas.width = canvas.offsetWidth; 
    canvas.height = canvas.offsetHeight; 
    redraw(); 
} 
window.addEventListener("resize", resizeCanvas); 
resizeCanvas(); 
saveState(); 
function saveState() {
    history.push(JSON.parse(JSON.stringify(points)));
    redoStack = [];
}

function commitStroke() { 
    if (currentStroke.length === 0) return; 
    points.push(...currentStroke); 
    currentStroke = []; 
    isStrokeDirty = true; 
} 
function redraw() { 
    ctx.setTransform(1, 0, 0, 1, 0, 0); 
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    
    drawGrid(); 
    
    if (history.length > 0) { 
        const img = new Image(); 
        img.src = history[history.length - 1].image; 
        img.onload = () => { 
            ctx.setTransform(scale, 0, 0, scale, 0, 0); 
            ctx.drawImage(img, 0, 0); 
            ctx.setTransform(1, 0, 0, 1, 0, 0);  
        }; 
    }  
        drawAxes(); 
    } 
function redrawDrawing() {
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);

  ctx.setTransform(scale,0,0,scale,0,0);

  replayPoints(); // REQUIRED
}
function replayPoints() {
  if (points.length < 2) return;

  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2 / scale;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.stroke();
}
document.getElementById("zoomIn").onclick = () => { 
    scale *= 1.1; 
    scale = Math.min(scale, 5); 
    redraw(); 
};
document.getElementById("zoomOut").onclick = () => { 
    scale *= 0.9; 
    scale = Math.max(scale, 0.3); 
    redraw(); 
}; 
function addPoint(x, y) { 
    points.push({ x, y }); 
} 
document.querySelectorAll("[data-tool]").forEach(btn => { 
    btn.onclick = () => { if (drawing) { commitStroke(); saveState(); saveToDB(); drawing = false; } document.querySelectorAll("[data-tool]").forEach(b => b.classList.remove("active")); btn.classList.add("active"); tool = btn.dataset.tool; }; }); document.querySelectorAll("[data-color]").forEach(btn => { btn.onclick = () => { color = btn.dataset.color; }; }); canvas.addEventListener("mousedown", e => { drawing = true; startX = e.offsetX / scale; startY = e.offsetY / scale; endX = startX; endY = startY; currentStroke = [{ x: startX, y: startY }]; }); 
    canvas.addEventListener("mousemove", e => { 
        if (!drawing) return; 
        ctx.setTransform(scale, 0, 0, scale, 0, 0); 
        const x = e.offsetX / scale; 
        const y = e.offsetY / scale; 
        ctx.strokeStyle = color; 
        ctx.lineWidth = (tool === "eraser") ? 20 / scale : 2 / scale; 
        ctx.lineJoin = ctx.lineCap = "round"; 
        ctx.globalCompositeOperation = (tool === "eraser") ? "destination-out" : "source-over"; 
        if (tool === "freehand" || tool === "eraser") { 
            ctx.beginPath(); 
            ctx.moveTo(startX, startY); 
            ctx.lineTo(x, y); 
            ctx.stroke(); 
            currentStroke.push({ x, y }); 
            startX = x; 
            startY = y; 
        } 
        else if (tool === "line") { 
            previewRedraw(); 
            ctx.beginPath(); 
            ctx.moveTo(startX, startY); 
            ctx.lineTo(x, y); 
            ctx.stroke(); 
        } 
        else if (tool === "circle") { 
            previewRedraw(); 
            const r = Math.hypot(x - startX, y - startY); 
            ctx.beginPath(); 
            ctx.arc(startX, startY, r, 0, Math.PI * 2); 
            ctx.stroke(); 
        } 
        else if (tool === "triangle") { 
            previewRedraw(); 
            ctx.beginPath(); 
            ctx.moveTo(startX, startY); 
            ctx.lineTo(x, y); 
            ctx.lineTo(startX * 2 - x, y); 
            ctx.closePath(); 
            ctx.stroke(); 
        } 
        else if (tool === "curve") { 
            previewRedraw(); 
            endX = x; 
            endY = y; 
            const cx = (startX + endX) / 2; 
            const cy = startY - (startY - y); 
            ctx.beginPath(); 
            ctx.moveTo(startX, startY); 
            ctx.quadraticCurveTo(cx, cy, endX, endY); 
            ctx.stroke(); 
        } 
        else if (tool === "rect") { 
            previewRedraw(); 
            ctx.beginPath(); 
            ctx.rect(startX, startY, x - startX, y - startY); 
            ctx.stroke(); 
        } 
    }); 
canvas.addEventListener("mouseup", e => { 
    if (!drawing) return; 
    drawing = false; 
    const mx = e.offsetX / scale; 
    const my = e.offsetY / scale; 
    ctx.globalCompositeOperation = "source-over"; 
    if (tool === "line") { 
        currentStroke.push({ x: startX, y: startY }); 
        currentStroke.push({ x: mx, y: my }); 
    } 
    if (tool === "rect") { 
        currentStroke.push( { x: startX, y: startY }, { x: mx, y: startY }, { x: mx, y: my }, { x: startX, y: my } ); 
    } 
    if (tool === "circle") { 
        currentStroke.push( { x: startX, y: startY }, { x: mx, y: my } ); 
    } 
    if (tool === "triangle") { 
        currentStroke.push( { x: startX, y: startY }, { x: mx, y: my }, { x: startX * 2 - mx, y: my } ); 
    } 
    if (tool === "curve") { 
        const cx = (startX + mx) / 2; 
        const cy = startY - (startY - my); 
        currentStroke.push( { x: startX, y: startY }, { x: cx, y: cy }, { x: mx, y: my } ); } 
        commitStroke(); 
        saveState(); 
        saveToDB(); 
        ctx.setTransform(1, 0, 0, 1, 0, 0); 
    }); 
document.getElementById("undo").onclick = () => { 
    if (history.length > 1) { 
        redoStack.push(history.pop()); 
        const prevState = history[history.length - 1]; 
        points = [...prevState.points]; redraw(); } 
    }; 
document.getElementById("redo").onclick = () => { 
    if (redoStack.length > 0) { 
        const nextState = redoStack.pop(); 
        history.push(nextState); 
        points = [...nextState.points]; redraw(); 
    } 
}; 
document.getElementById("reset").onclick = () => { 
    history = []; 
    redoStack = []; 
    points = []; 
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    document.getElementById("outputBox").value = ""; 
    db.run(`DELETE FROM canvas_states`); 
    persistDB(); 
}; 
document.getElementById("aiCalculateBtn").onclick = () => { 
    if (points.length < 2) { 
        alert("Draw at least 2 points first!"); return; 
    } 
fetch("http://127.0.0.1:5000/ai_generate_equation", { 
    method: "POST", headers: { "Content-Type": "application/json" }, 
    body: JSON.stringify({ points: points }) 
}) .then(res => res.json()) .then(data => { 
    if (data.error) { 
        alert("Error: " + data.error); 
    } else { 
        document.getElementById("outputBox").value = data.ai_equation || JSON.stringify(data); 
    } 
}) 
    .catch(err => { 
            console.error("Fetch Error:", err); 
            alert("Check the working of Backend server (Flask + AI)"); 
        }); 
    };