import { useEffect, useRef, useState } from "react";

export default function SelectionSortGameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [array, setArray] = useState<number[]>([
    2, 5, 10, 8, 1, 4, 6, 3, 15, 11, 13, 14, 7, 12, 9,
  ]);

  const blockSize = 90; // aumentei de 60 para 90
  const groundY = 300; // antes 200, proporcionalmente maior
  const playerY = 210; // antes 140

  const [playerIndex, setPlayerIndex] = useState(0);
  const [sortedIndex, setSortedIndex] = useState(0);

  const [selectedMinIndex, setSelectedMinIndex] = useState<number | null>(null);
  const [discardedIndexes, setDiscardedIndexes] = useState<Set<number>>(new Set());

  const [gameStarted, setGameStarted] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const [musicMuted, setMusicMuted] = useState(false);

  const [videoReady, setVideoReady] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/Dala.jpeg";
    imageRef.current = img;
  }, []);

  useEffect(() => {
    const music = new Audio("/tema.mp3");
    music.loop = true;
    music.volume = 0.5;
    music.muted = musicMuted;
    musicRef.current = music;
    return () => {
      music.pause();
    };
  }, []);

  useEffect(() => {
    if (musicRef.current) {
      musicRef.current.muted = musicMuted;
    }
  }, [musicMuted]);

  const resetSelection = () => {
    setSelectedMinIndex(null);
    setDiscardedIndexes(new Set());
    setPlayerIndex(sortedIndex);
  };

  const swapAndAdvance = (minIdx: number) => {
    if (minIdx === sortedIndex) {
      setSortedIndex((prev) => prev + 1);
      resetSelection();
      return;
    }

    const newArr = [...array];
    [newArr[sortedIndex], newArr[minIdx]] = [newArr[minIdx], newArr[sortedIndex]];
    setArray(newArr);
    setSortedIndex((prev) => prev + 1);
    resetSelection();
  };

  useEffect(() => {
    if (!gameStarted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;

    const draw = () => {
      // Limpa o canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Pinta o fundo em azul clarinho
      ctx.fillStyle = "#d7ebfbff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      array.forEach((num, i) => {
        let color = "lightgray";
        if (i < sortedIndex) color = "lightgreen";
        else if (i === selectedMinIndex) color = "yellow";
        else if (discardedIndexes.has(i)) color = "salmon";

        ctx.fillStyle = color;
        ctx.fillRect(i * blockSize, groundY, blockSize, blockSize);

        ctx.strokeStyle = "black";
        ctx.strokeRect(i * blockSize, groundY, blockSize, blockSize);

        ctx.fillStyle = "black";
        ctx.font = "30px Arial"; // antes 20px
        ctx.textAlign = "center";
        ctx.fillText(String(num), i * blockSize + blockSize / 2, groundY + 55); // antes 35
      });

      ctx.fillStyle = "deepskyblue";
      ctx.fillRect(playerIndex * blockSize, playerY, blockSize, blockSize);

      const img = imageRef.current;
      if (img && img.complete) {
        ctx.drawImage(img, playerIndex * blockSize, playerY, blockSize, blockSize);
      } else {
        ctx.fillStyle = "black";
        ctx.font = "bold 36px Arial"; // antes 24px
        ctx.textAlign = "center";
        ctx.fillText("?", playerIndex * blockSize + blockSize / 2, playerY + 48); // antes 32
      }

      raf = requestAnimationFrame(draw);
    };

    draw();

    return () => cancelAnimationFrame(raf);
  }, [
    array,
    playerIndex,
    sortedIndex,
    selectedMinIndex,
    discardedIndexes,
    gameStarted,
  ]);

  useEffect(() => {
    if (!gameStarted) return;
    if (sortedIndex >= array.length) return;

    if (playerIndex < sortedIndex) return;

    if (selectedMinIndex === null) {
      setSelectedMinIndex(playerIndex);
      setDiscardedIndexes(new Set());
      return;
    }

    if (playerIndex === selectedMinIndex) return;
    if (discardedIndexes.has(playerIndex)) return;

    if (array[playerIndex] < array[selectedMinIndex]) {
      setDiscardedIndexes((prev) => {
        const newSet = new Set(prev);
        newSet.add(selectedMinIndex);
        return newSet;
      });
      setSelectedMinIndex(playerIndex);
    } else {
      setDiscardedIndexes((prev) => {
        const newSet = new Set(prev);
        newSet.add(playerIndex);
        return newSet;
      });
    }
  }, [playerIndex]);

  useEffect(() => {
    if (!gameStarted) return;
    if (sortedIndex >= array.length) return;
    if (selectedMinIndex === null) return;

    const totalNotSorted = array.length - sortedIndex;
    const totalMarked = discardedIndexes.size + 1;

    if (totalMarked >= totalNotSorted) {
      swapAndAdvance(selectedMinIndex);
    }
  }, [discardedIndexes, selectedMinIndex]);

  useEffect(() => {
    if (!gameStarted) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (sortedIndex >= array.length) return;

      if (e.key === "ArrowRight") {
        setPlayerIndex((prev) => Math.min(prev + 1, array.length - 1));
      }

      if (e.key === "ArrowLeft") {
        setPlayerIndex((prev) => Math.max(prev - 1, sortedIndex));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sortedIndex, gameStarted, array.length]);

  // Quando o jogo termina, mostrar o vídeo, pausar a música e resetar o estado do vídeo
  useEffect(() => {
    if (!gameStarted) return;

    if (sortedIndex >= array.length) {
      musicRef.current?.pause();
      setShowVideo(true);
      setVideoReady(false);

      // Limpar timer antigo se existir
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [sortedIndex, gameStarted]);

  // Função para iniciar o timer quando o vídeo estiver pronto para tocar
  const handleVideoCanPlay = () => {
    setVideoReady(true);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      setShowVideo(false);
      timerRef.current = null;
    }, 4000); // Duração que o vídeo ficará visível
  };

  return (
    <div style={{ position: "relative", width: "100%", minHeight: 600 }}>
      {!gameStarted && (
        <div
          style={{
            height: "100vh",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <button
            onClick={() => {
              setGameStarted(true);
              musicRef.current
                ?.play()
                .catch((err) => {
                  console.warn("Erro ao tentar tocar música:", err);
                });
              setPlayerIndex(sortedIndex);
            }}
            style={{
              fontSize: "1.8rem",
              padding: "15px 30px",
              cursor: "pointer",
            }}
          >
            ▶️ Iniciar Jogo
          </button>
        </div>
      )}

      {gameStarted && (
        <>
          {/* Botão Mute/Unmute */}
          <button
            onClick={() => setMusicMuted((prev) => !prev)}
            style={{
              position: "absolute",
              top: 15,
              right: 15,
              padding: "4px 8px",
              fontSize: "14px",
              cursor: "pointer",
              border: "1px solid #000",
              backgroundColor: musicMuted ? "#eee" : "#ddd",
              color: "#000",
              userSelect: "none",
              zIndex: 1000,
              borderRadius: 4,
            }}
          >
            {musicMuted ? "🔇" : "🔊"}
          </button>

          {/* Canvas do jogo */}
          <canvas
            ref={canvasRef}
            width={blockSize * Math.max(array.length, 6)}
            height={450} // maior que antes (360)
            style={{
              border: "1px solid black",
              display: "block",
              margin: "30px auto",
              position: "relative",
              zIndex: 1,
              backgroundColor: "#bbe1fd67",
            }}
          />
        </>
      )}

      {/* Vídeo em sobreposição */}
      {showVideo && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "rgba(0,0,0,0.4)",
            zIndex: 10,
          }}
        >
          <video
            ref={videoRef}
            width="270"
            height="480"
            autoPlay
            playsInline
            controls={false}
            onCanPlay={handleVideoCanPlay}
            style={{
              border: "3px solid white",
              borderRadius: "10px",
              boxShadow: "0 0 20px black",
              backgroundColor: "black",
            }}
          >
            <source src="/video.mp4" type="video/mp4" />
            Seu navegador não suporta vídeo.
          </video>
          {!videoReady && (
            <div
              style={{
                position: "absolute",
                color: "white",
                fontSize: "20px",
                fontWeight: "bold",
              }}
            >
              Carregando vídeo...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
