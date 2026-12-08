import { useMemo } from 'react';
export interface SquareProps {
    value: string | null,
    onSquareClick: () => void;
}

export const Square = ({ value, onSquareClick }: SquareProps) => {

    const colorCss = useMemo(() => {
        if (value === 'X') return 'color-x';
        else if (value === 'O') return 'color-o';
        return '';
    });
    return <button className={`square ${colorCss}`} onClick={onSquareClick}>{value}</button>;
};