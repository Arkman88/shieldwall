import { type BattleSpeed } from '../../integration/battleSessionTypes'

type BattleSpeedButtonProps = {
  speed: BattleSpeed
  disabled?: boolean
  onChange: (speed: BattleSpeed) => void
}

export const BattleSpeedButton = ({ speed, disabled = false, onChange }: BattleSpeedButtonProps) => (
  <button
    disabled={disabled}
    aria-label={`Скорость симуляции ×${speed}. Переключить скорость`}
    title="Скорость симуляции: ×1 → ×2 → ×4 → ×1"
    onClick={() => onChange(speed === 4 ? 1 : speed === 1 ? 2 : 4)}
  >×{speed}</button>
)
