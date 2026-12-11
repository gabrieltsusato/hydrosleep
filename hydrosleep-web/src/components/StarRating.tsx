import { Star } from 'lucide-react';

interface Props {
  value: number | null;
  onChange: (v: number | null) => void;
  disabled?: boolean;
}

export function StarRating({ value, onChange, disabled }: Props) {
  return (
    <div className="flex items-center justify-center gap-1" role="radiogroup" aria-label="Qualidade do sono">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value !== null && n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
            disabled={disabled}
            // Tocar na mesma estrela de novo limpa a seleção
            onClick={() => onChange(value === n ? null : n)}
            className="rounded-xl p-2 transition active:scale-90 disabled:opacity-60"
          >
            <Star
              size={32}
              className={active ? 'fill-amber-400 text-amber-400' : 'text-muted'}
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
