import { useState, useEffect } from 'react';
import { doc, setDoc, onSnapshot, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Square } from './Square.tsx';

interface WinResult {
    winner: string;
    line: [number, number][];
}

function calculateWinner(
    squares: (string | null)[][],
    lastRow: number,
    lastCol: number
): WinResult | null {
    const player = squares[lastRow][lastCol];
    if (!player) return null;

    const opponent = player === 'X' ? 'O' : 'X';
    const maxRow = squares.length;
    const maxCol = squares[0].length;

    const directions = [
        [0, 1],  // Ngang
        [1, 0],  // Dọc
        [1, 1],  // Chéo chính (\)
        [1, -1], // Chéo phụ (/)
    ];

    for (const [dr, dc] of directions) {
        let count = 1;
        const line: [number, number][] = [[lastRow, lastCol]];

        // 1. Đếm tiến về phía trước (+dr, +dc)
        let r1 = lastRow + dr;
        let c1 = lastCol + dc;
        while (r1 >= 0 && r1 < maxRow && c1 >= 0 && c1 < maxCol && squares[r1][c1] === player) {
            line.push([r1, c1]);
            count++;
            r1 += dr;
            c1 += dc;
        }
        const isBlockedForward =
            r1 >= 0 && r1 < maxRow && c1 >= 0 && c1 < maxCol && squares[r1][c1] === opponent;

        // 2. Đếm lùi về phía sau (-dr, -dc)
        let r2 = lastRow - dr;
        let c2 = lastCol - dc;
        while (r2 >= 0 && r2 < maxRow && c2 >= 0 && c2 < maxCol && squares[r2][c2] === player) {
            line.push([r2, c2]);
            count++;
            r2 -= dr;
            c2 -= dc;
        }
        const isBlockedBackward =
            r2 >= 0 && r2 < maxRow && c2 >= 0 && c2 < maxCol && squares[r2][c2] === opponent;

        // Thắng khi có >= 5 quân liên tiếp, HOẶC đúng 4 quân liên tiếp thoáng cả 2 đầu
        if (count >= 5 || (count === 4 && !isBlockedForward && !isBlockedBackward)) {
            return { winner: player, line };
        }
    }

    return null;
}

const maxRow = 25;
const maxCol = 55;
const createEmptyBoard = () => Array.from({ length: maxRow }, () => Array(maxCol).fill(null));

export const Board = () => {
    const [squares, setSquares] = useState<(string | null)[][]>(createEmptyBoard);
    const [xIsNext, setXIsNext] = useState<boolean>(true);
    const [winner, setWinner] = useState<string | null>(null);
    const [winningLine, setWinningLine] = useState<[number, number][]>([]);

    const [mode, setMode] = useState<'offline' | 'online' | null>(null);
    const [roomId, setRoomId] = useState<string>('');
    const [joinedRoom, setJoinedRoom] = useState<string | null>(null);
    const [myRole, setMyRole] = useState<'X' | 'O' | null>(null);

    // Lắng nghe dữ liệu bàn cờ + danh sách ô thắng từ Firebase
    useEffect(() => {
        if (mode !== 'online' || !joinedRoom) return;

        const roomRef = doc(db, 'rooms', joinedRoom);
        const unsubscribe = onSnapshot(roomRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.data();
                setSquares(JSON.parse(data.board));
                setXIsNext(data.xIsNext);
                setWinner(data.winner);
                setWinningLine(data.winningLine ? JSON.parse(data.winningLine) : []);
            }
        });

        return () => unsubscribe();
    }, [mode, joinedRoom]);

    const startOffline = () => {
        setMode('offline');
        setSquares(createEmptyBoard());
        setXIsNext(true);
        setWinner(null);
        setWinningLine([]);
    };

    const createRoom = async () => {
        const newRoomId = Math.random().toString(36).substring(2, 7).toUpperCase();
        const roomRef = doc(db, 'rooms', newRoomId);

        await setDoc(roomRef, {
            board: JSON.stringify(createEmptyBoard()),
            xIsNext: true,
            winner: null,
            winningLine: JSON.stringify([]),
        });

        setMode('online');
        setRoomId(newRoomId);
        setJoinedRoom(newRoomId);
        setMyRole('X');
    };

    const joinRoom = async () => {
        if (!roomId.trim()) return;
        const cleanId = roomId.trim().toUpperCase();
        const roomRef = doc(db, 'rooms', cleanId);
        const snap = await getDoc(roomRef);

        if (!snap.exists()) {
            alert('Không tìm thấy mã phòng này!');
            return;
        }

        setMode('online');
        setJoinedRoom(cleanId);
        setMyRole('O');
    };

    const handleClick = async (rowIndex: number, colIndex: number) => {
        if (winner || squares[rowIndex][colIndex]) return;

        if (mode === 'offline') {
            const nextSquares = squares.map((row, rIdx) => {
                if (rIdx !== rowIndex) return row;
                return row.map((cell, cIdx) =>
                    cIdx === colIndex ? (xIsNext ? 'X' : 'O') : cell
                );
            });

            const winResult = calculateWinner(nextSquares, rowIndex, colIndex);
            setSquares(nextSquares);
            setXIsNext(!xIsNext);
            if (winResult) {
                setWinner(winResult.winner);
                setWinningLine(winResult.line);
            }
            return;
        }

        if (mode === 'online' && joinedRoom) {
            const isMyTurn = (xIsNext && myRole === 'X') || (!xIsNext && myRole === 'O');
            if (!isMyTurn) return;

            const nextSquares = squares.map((row, rIdx) => {
                if (rIdx !== rowIndex) return row;
                return row.map((cell, cIdx) =>
                    cIdx === colIndex ? (xIsNext ? 'X' : 'O') : cell
                );
            });

            const winResult = calculateWinner(nextSquares, rowIndex, colIndex);

            const roomRef = doc(db, 'rooms', joinedRoom);
            await updateDoc(roomRef, {
                board: JSON.stringify(nextSquares),
                xIsNext: !xIsNext,
                winner: winResult ? winResult.winner : null,
                winningLine: JSON.stringify(winResult ? winResult.line : []),
            });
        }
    };

    const resetBoard = async () => {
        if (mode === 'offline') {
            setSquares(createEmptyBoard());
            setXIsNext(true);
            setWinner(null);
            setWinningLine([]);
            return;
        }

        if (mode === 'online' && joinedRoom) {
            const roomRef = doc(db, 'rooms', joinedRoom);
            await updateDoc(roomRef, {
                board: JSON.stringify(createEmptyBoard()),
                xIsNext: true,
                winner: null,
                winningLine: JSON.stringify([]),
            });
        }
    };

    const backToMenu = () => {
        setMode(null);
        setJoinedRoom(null);
        setMyRole(null);
        setRoomId('');
        setSquares(createEmptyBoard());
        setXIsNext(true);
        setWinner(null);
        setWinningLine([]);
    };

    if (!mode || (mode === 'online' && !joinedRoom)) {
        return (
            <div className="container mt-4" style={{ maxWidth: 420 }}>
                <div className="card p-4 shadow-sm">
                    <h4 className="mb-3 text-center">Cờ Caro</h4>

                    <button
                        className="btn btn-primary w-100 mb-3"
                        onClick={startOffline}
                    >
                        Chơi 2 người trên 1 máy (Offline)
                    </button>

                    <hr />

                    <button
                        className="btn btn-success w-100 mb-3"
                        onClick={createRoom}
                    >
                        Tạo phòng Online (Cầm X)
                    </button>

                    <div className="input-group">
                        <input
                            type="text"
                            className="form-control"
                            placeholder="Nhập mã phòng..."
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                        />
                        <button
                            className="btn btn-outline-success"
                            onClick={joinRoom}
                        >
                            Vào phòng (Cầm O)
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="game-container p-2 p-md-3">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 mb-md-3">
                <div className="d-flex align-items-center flex-wrap gap-2">
                    <button
                        className="btn btn-secondary btn-sm"
                        onClick={backToMenu}
                    >
                        ← Đổi chế độ
                    </button>

                    <button
                        className="btn btn-danger btn-sm fw-bold"
                        onClick={resetBoard}
                    >
                        Reset
                    </button>
                </div>

                {mode === 'offline' ? (
                    <span className="badge bg-light text-dark border fs-6 py-2 px-3 status-badge">
                        Offline |{' '}
                        {winner
                            ? `🎉 Người thắng: ${winner}`
                            : `Lượt hiện tại: ${xIsNext ? 'X' : 'O'}`}
                    </span>
                ) : (
                    <span className="badge bg-light text-dark border fs-6 py-2 px-3 status-badge">
                        Phòng: <strong className="text-primary">{joinedRoom}</strong> | Cầm:{' '}
                        <strong>{myRole}</strong> |{' '}
                        {winner
                            ? `🎉 Người thắng: ${winner}`
                            : `Lượt: ${xIsNext ? 'X' : 'O'} ${
                                (xIsNext && myRole === 'X') || (!xIsNext && myRole === 'O')
                                    ? '(Lượt của bạn)'
                                    : '(Chờ đối thủ...)'
                            }`}
                    </span>
                )}
            </div>

            <div className="board-wrapper">
                {squares.map((row, rowIndex) => (
                    <div key={rowIndex} className="board-row">
                        {row.map((cell, colIndex) => {
                            const isWinning = winningLine.some(
                                ([r, c]) => r === rowIndex && c === colIndex
                            );
                            return (
                                <Square
                                    key={colIndex}
                                    value={cell}
                                    isWinning={isWinning}
                                    onSquareClick={() => handleClick(rowIndex, colIndex)}
                                />
                            );
                        })}
                    </div>
                ))}
            </div>
        </div>
    );
};