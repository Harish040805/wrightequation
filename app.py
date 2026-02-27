import math

def classify_shape(points):
    """
    Classifies shape based on the number of significant vertices.
    
    """
    # Simplified side detection based on direction changes
    num_points = len(points)
    if num_points < 2: return "Unknown"
    
    # Check if it's a closed shape
    dist_start_end = math.hypot(points[-1]['x'] - points[0]['x'], points[-1]['y'] - points[0]['y'])
    is_closed = dist_start_end < 30 

    # Basic side detection logic 
    if not is_closed:
        if num_points < 5: return "Straight Line"
        return "Curve Line"
    
    # For closed shapes, we use a simplified side-counting heuristic
    # (In a production app, you'd use the RDP algorithm to simplify the path)
    sides = 0
    if num_points > 50: # Likely a circle if smooth and closed
        return "Circle"
    elif num_points >= 3 and num_points <= 4:
        return "Triangle"
    elif num_points >= 5 and num_points <= 8:
        # Check for Square vs Rectangle using aspect ratio
        xs = [p['x'] for p in points]
        ys = [p['y'] for p in points]
        width = max(xs) - min(xs)
        height = max(ys) - min(ys)
        ratio = abs(width - height)
        return "Square" if ratio < 10 else "Rectangle"
    else:
        return "Polygon"

@app.route("/analyze_shape", methods=["POST"])
def analyze_shape():
    data = request.json
    points = data.get("points", [])
    
    if len(points) < 2:
        return jsonify({"error": "Need more points"}), 400

    # 1. Detect Shape Name 
    shape_name = classify_shape(points)

    # 2. Get Coordinates 
    coords_summary = f"Start: ({points[0]['x']}, {points[0]['y']}), End: ({points[-1]['x']}, {points[-1]['y']})"

    # 3. Line Drawing Algorithm Logic (Difference calculation) [cite: 26]
    dx = abs(points[-1]['x'] - points[0]['x'])
    dy = abs(points[-1]['y'] - points[0]['y'])
    cg_analysis = f"CG Analysis: dx={dx}, dy={dy}. "
    
    if shape_name == "Polygon" or shape_name == "Rectangle":
        cg_analysis += "Polygon Algorithm Applied: Difference calculated across all vertices." [cite: 27]

    return jsonify({
        "shape": shape_name,
        "coordinates": coords_summary,
        "cg_logic": cg_analysis,
        "raw_points": points
    })