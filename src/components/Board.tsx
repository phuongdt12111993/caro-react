import { useState } from 'react';
import { Square } from './Square.tsx';

function calculateWinner(
    squares: (string | null)[][],
    lastRow: number,
    lastCol: number
): string | null {
    const player = squares[lastRow][lastCol];
    if (!player) return null;

    const numRows = squares.length;
    const numCols = squares[0].length;
    const winCount = 4;

    // 4 trục hướng: Ngang, Dọc, Chéo chính, Chéo phụ
    const directions = [
        [0, 1],
        [1, 0],
        [1, 1],
        [1, -1],
    ];

    for (const [dr, dc] of directions) {
        let count = 1; // Tính sẵn ô vừa đánh là 1

        // 1. Đếm tiến về phía trước (+dr, +dc)
        let r = lastRow + dr;
        let c = lastCol + dc;
        while (
            r >= 0 &&
            r < numRows &&
            c >= 0 &&
            c < numCols &&
            squares[r][c] === player
            ) {
            count++;
            r += dr;
            c += dc;
        }

        // 2. Đếm lùi về phía sau (-dr, -dc)
        r = lastRow - dr;
        c = lastCol - dc;
        while (
            r >= 0 &&
            r < numRows &&
            c >= 0 &&
            c < numCols &&
            squares[r][c] === player
            ) {
            count++;
            r -= dr;
            c -= dc;
        }

        // Tổng 2 đầu >= 4 là thắng
        console.log(count + " " + winCount)
        if (count >= winCount) {
            return player;
        }
    }

    return null;
}

export const Board = ()=> {
    const maxRow =  55;
    const maxCol =  55;
    const [squares, setSquares] = useState<(string | null)[][]>(() =>
        Array.from({ length: maxRow }, () => Array(maxCol).fill(null))
    );
    const [xIsNext, setXIsNext] = useState<boolean>(true);

    const handleClick = (rowIndex, colIndex) => {
        if (squares[rowIndex][colIndex]) return;
        const nextSquares = squares.map((row, rIdx) => {
            if (rIdx !== rowIndex) return row;
            return row.map((cell, cIdx) =>
                cIdx === colIndex ? (xIsNext ? 'X' : 'O') : cell
            );
        });

        setSquares(nextSquares);
        setXIsNext(!xIsNext);
        const  r = calculateWinner(nextSquares, rowIndex, colIndex);
        if (r) alert(r + " is the winner!");
    }

    const resetBoard = () => {
        setSquares(Array.from({ length: maxRow }, () => Array(maxCol).fill(null)));
        setXIsNext(true);
    };

    return (
        <div>
            <button onClick={resetBoard}>Reset</button>
            {squares.map((row, rowIndex) => (
                <div key={rowIndex} className="board-row">
                    {row.map((cell, colIndex) => (
                        <Square
                            key={colIndex}
                            value={cell}
                            onSquareClick={() => handleClick(rowIndex, colIndex)}
                        />
                    ))}
                </div>
            ))}
        </div>
    )
}