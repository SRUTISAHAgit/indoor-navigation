import { useRef, useEffect, useState } from "react";

function App() {
  const canvasRef = useRef(null);

  const [points, setPoints] = useState([]);
  const [lines, setLines] = useState([]);
  const [selectedPoint, setSelectedPoint] = useState(null);

  const [startPoint, setStartPoint] = useState(null);
  const [endPoint, setEndPoint] = useState(null);
  const [route, setRoute] = useState([]);
  const [directions, setDirections] = useState([]);

  const [startName, setStartName] = useState("");
  const [endName, setEndName] = useState("");

  // ---------- DRAW EVERYTHING ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.src = "/floor1.png"; // put your map image in public folder

    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // draw lines
      lines.forEach(line => {
        ctx.beginPath();
        ctx.moveTo(line.from.x, line.from.y);
        ctx.lineTo(line.to.x, line.to.y);
        ctx.strokeStyle = "gray";
        ctx.lineWidth = 3;
        ctx.stroke();
      });

      // draw route in yellow
      if (route.length > 1) {
        ctx.beginPath();
        ctx.moveTo(route[0].x, route[0].y);
        route.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = "yellow";
        ctx.lineWidth = 5;
        ctx.stroke();
      }

      // draw points
      points.forEach(p => {
        let color = "blue";
        if (p === startPoint) color = "green";
        if (p === endPoint) color = "red";

        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // draw name
        ctx.font = "12px Arial";
        ctx.fillStyle = "black";
        ctx.fillText(p.name, p.x + 8, p.y - 8);
      });
    };
  }, [points, lines, startPoint, endPoint, route]);

  // ---------- HANDLE CLICK ----------
  const handleClick = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // check if clicked on existing point
    const clickedPoint = points.find(
      p => Math.hypot(p.x - x, p.y - y) < 10
    );

    if (clickedPoint) {
      // connect points
      if (selectedPoint) {
        setLines([...lines, { from: selectedPoint, to: clickedPoint }]);
        setSelectedPoint(null);
      } else {
        setSelectedPoint(clickedPoint);
      }
    } else {
      // add point with name
      const name = prompt("Enter name for this point:");
      if (!name) return;
      setPoints([...points, { x, y, name }]);
    }
  };

  // ---------- SAVE MAP ----------
  const saveMap = () => {
    const mapData = {
      points,
      lines: lines.map(l => ({
        from: points.indexOf(l.from),
        to: points.indexOf(l.to)
      }))
    };

    const blob = new Blob([JSON.stringify(mapData, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "map.json";
    a.click();
  };

  // ---------- LOAD MAP ----------
  const loadMap = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const data = JSON.parse(event.target.result);

      const newPoints = data.points;
      const newLines = data.lines.map(l => ({
        from: newPoints[l.from],
        to: newPoints[l.to]
      }));

      setPoints(newPoints);
      setLines(newLines);
      setStartPoint(null);
      setEndPoint(null);
      setRoute([]);
      setDirections([]);
    };
    reader.readAsText(file);
  };

  // ---------- FIND ROUTE BY NAME ----------
  const findRouteByName = () => {
    const start = points.find(p => p.name === startName);
    const end = points.find(p => p.name === endName);

    if (!start || !end) {
      alert("Start or End point not found!");
      return;
    }

    setStartPoint(start);
    setEndPoint(end);

    // BFS shortest path
    const visited = new Set();
    const queue = [[start]];
    visited.add(start);

    while (queue.length > 0) {
      const path = queue.shift();
      const last = path[path.length - 1];

      if (last === end) {
        setRoute(path);

        // directions
        const dirs = [];
        for (let i = 0; i < path.length - 1; i++) {
          dirs.push(`Walk from ${path[i].name} → ${path[i + 1].name}`);
        }
        setDirections(dirs);

        return;
      }

      lines.forEach(line => {
        let next = null;
        if (line.from === last) next = line.to;
        if (line.to === last) next = line.from;

        if (next && !visited.has(next)) {
          visited.add(next);
          queue.push([...path, next]);
        }
      });
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Indoor Navigation FYP</h1>

      <p>
        Blue = point | Green = Start | Red = Destination<br />
        Click empty = add point | Click two points = connect
      </p>

      <div style={{ marginBottom: "10px" }}>
        <button onClick={saveMap}>Save Map</button>{" "}
        <input type="file" onChange={loadMap} />
      </div>

      <div style={{ marginBottom: "10px" }}>
        Start: <input value={startName} onChange={e => setStartName(e.target.value)} />
        End: <input value={endName} onChange={e => setEndName(e.target.value)} />
        <button onClick={findRouteByName}>Find Route</button>
      </div>

      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        onClick={handleClick}
        style={{ border: "2px solid black" }}
      />

      {directions.length > 0 && (
        <div>
          <h3>Directions:</h3>
          <ol>
            {directions.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

export default App;
