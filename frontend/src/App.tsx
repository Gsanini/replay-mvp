import { useEffect, useRef, useState } from "react";

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const [segments, setSegments] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [replay, setReplay] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const API_URL = "http://localhost:3001";

  // 🔄 buscar segmentos
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/live`);
        const data = await res.json();

        setSegments(data.map((url: string) => `${API_URL}/${url}`));
      } catch (err) {
        console.error(err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // ▶️ tocar vídeo
  useEffect(() => {
    if (videoRef.current && segments.length > 0) {
      videoRef.current.src = segments[currentIndex];
      videoRef.current.play().catch(() => {});
    }
  }, [segments, currentIndex]);

  // 🔁 próximo segmento
  const handleEnded = () => {
    setCurrentIndex((prev) => (prev + 1) % segments.length);
  };

  // 🔘 replay
  const handleReplay = async () => {
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/replay`, {
        method: "POST",
      });

      const path = await res.text();
      setReplay(`${API_URL}/${path}`);
    } catch (err) {
      console.error(err);
      alert("Erro ao gerar replay");
    }

    setLoading(false);
  };

  return (
    <div style={{ padding: 20, textAlign: "center" }}>
      <h1>🎥 Replay MVP</h1>

      {/* 🎥 LIVE */}
      <video
        ref={videoRef}
        onEnded={handleEnded}
        autoPlay
        muted
        style={{ width: "600px", borderRadius: "10px" }}
      />

      <br />
      <br />

      {/* 🔘 BOTÃO */}
      <button onClick={handleReplay} disabled={loading}>
        {loading ? "Gerando..." : "Gerar Replay (últimos 10s)"}
      </button>

      <br />
      <br />

      {/* 🎬 REPLAY */}
      {replay && (
        <video controls autoPlay style={{ width: "600px" }}>
          <source src={replay} />
        </video>
      )}
    </div>
  );
}

export default App;
