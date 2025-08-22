import { useEffect, useRef, useState } from "react";

export default function SelectionSortGameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  const [array, setArray] = useState<number[]>([
    2, 5, 10, 8, 1, 4, 6, 3, 15, 11, 13, 14, 7, 12, 9,
  ]);

  const blockSize = 60;
  const groundY = 200;
  const playerY = 140;

  const [playerIndex, setPlayerIndex] = useState(0);
  const [sortedIndex, setSortedIndex] = useState(0);

  const [selectedMinIndex, setSelectedMinIndex] = useState<number | null>(null);
  const [discardedIndexes, setDiscardedIndexes] = useState<Set<number>>(new Set());

  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = "/Dala.jpeg";
    imageRef.current = img;
  }, []);

  useEffect(() => {
    const music = new Audio("/tema.mp3");
    music.loop = true;
    music.volume = 0.5;
    musicRef.current = music;
    return () => {
      music.pause();
    };
  }, []);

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
      ctx.clearRect(0, 0, canvas.width, canvas.height);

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
        ctx.font = "20px Arial";
        ctx.textAlign = "center";
        ctx.fillText(String(num), i * blockSize + blockSize / 2, groundY + 35);
      });

      ctx.fillStyle = "deepskyblue";
      ctx.fillRect(playerIndex * blockSize, playerY, blockSize, blockSize);

      const img = imageRef.current;
      if (img && img.complete) {
        ctx.drawImage(
          img,
          playerIndex * blockSize,
          playerY,
          blockSize,
          blockSize
        );
      } else {
        ctx.fillStyle = "black";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        ctx.fillText("?", playerIndex * blockSize + blockSize / 2, playerY + 32);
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

  // Aqui está a mágica: toda vez que playerIndex muda, fazemos seleção/descarte automático
  useEffect(() => {
    if (!gameStarted) return;
    if (sortedIndex >= array.length) return;

    if (playerIndex < sortedIndex) return; // só trabalha na parte não ordenada

    if (selectedMinIndex === null) {
      // Primeiro a ser selecionado nessa rodada
      setSelectedMinIndex(playerIndex);
      setDiscardedIndexes(new Set());
      return;
    }

    if (playerIndex === selectedMinIndex) {
      // Passou no quadrado amarelo, nada muda
      return;
    }

    // Se já descartado, não muda nada
    if (discardedIndexes.has(playerIndex)) return;

    if (array[playerIndex] < array[selectedMinIndex]) {
      // Novo menor encontrado
      setDiscardedIndexes((prev) => {
        const newSet = new Set(prev);
        newSet.add(selectedMinIndex);
        return newSet;
      });
      setSelectedMinIndex(playerIndex);
    } else {
      // Descarta esse
      setDiscardedIndexes((prev) => {
        const newSet = new Set(prev);
        newSet.add(playerIndex);
        return newSet;
      });
    }
  }, [playerIndex]);

  // Verifica se todos os índices da parte não ordenada estão marcados
  useEffect(() => {
    if (!gameStarted) return;
    if (sortedIndex >= array.length) return;
    if (selectedMinIndex === null) return;

    const totalNotSorted = array.length - sortedIndex;
    const totalMarked = discardedIndexes.size + 1; // +1 para o selecionadoMinIndex

    if (totalMarked >= totalNotSorted) {
      // Faz a troca e avança para próxima rodada automaticamente
      swapAndAdvance(selectedMinIndex);
    }
  }, [discardedIndexes, selectedMinIndex]);

  useEffect(() => {
    if (!gameStarted) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (sortedIndex >= array.length) return;

      if (e.key === "ArrowRight") {
        setPlayerIndex((prev) =>
          Math.min(prev + 1, array.length - 1)
        );
      }

      if (e.key === "ArrowLeft") {
        setPlayerIndex((prev) =>
          Math.max(prev - 1, sortedIndex)
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sortedIndex, gameStarted, array.length]);

  return (
    <>
      {!gameStarted && (
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button
            onClick={() => {
              setGameStarted(true);
              musicRef.current?.play().catch((err) => {
                console.warn("Erro ao tentar tocar música:", err);
              });
              setPlayerIndex(sortedIndex);
            }}
            style={{
              fontSize: "1.5rem",
              padding: "10px 20px",
              cursor: "pointer",
            }}
          >
            ▶️ Iniciar Jogo
          </button>
        </div>
      )}
      {gameStarted && (
        <canvas
          ref={canvasRef}
          width={blockSize * Math.max(array.length, 6)}
          height={360}
          style={{ border: "1px solid black", display: "block", margin: "20px auto" }}
        />
      )}
    </>
  );
}
