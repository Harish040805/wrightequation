document.getElementById("aiCalculateBtn").onclick = () => { 
    if (points.length < 2) { 
        alert("Draw at least 2 points first!"); 
        return; 
    } 

    // Call the Shape Analysis Backend
    fetch("http://127.0.0.1:5000/analyze_shape", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ points: points }) 
    })
    .then(res => res.json())
    .then(data => { 
        if (data.error) { 
            alert("Error: " + data.error); 
        } else { 
            // Display formatted output in the outputBox [cite: 25, 26]
            const output = `
SHAPE DETECTED: ${data.shape}
----------------------------
COORDINATES:
${data.coordinates}

GRAPHICS ANALYSIS:
${data.cg_logic}
            `;
            document.getElementById("outputBox").value = output.trim(); 
        } 
    }) 
    .catch(err => { 
        console.error("Fetch Error:", err); 
        alert("Check the working of Backend server (Flask)"); 
    }); 
};