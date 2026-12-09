import { useMemo } from 'react';
interface SquareProps {
    value: string | null;
    isWinning?: boolean;
    onSquareClick: () => void;
}

export const Square = ({ value, isWinning, onSquareClick }: SquareProps) => {
    const colorClass = value === 'X' ? 'color-x' : value === 'O' ? 'color-o' : '';
    const winClass = isWinning ? 'winning-square' : '';

    return (
        <button
            className={`square ${colorClass} ${winClass}`}
            onClick={onSquareClick}
        >
            {value}
        </button>
    );
};