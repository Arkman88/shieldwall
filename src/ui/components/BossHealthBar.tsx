import { type BattleSnapshot } from '../../integration/battleSessionTypes'

type BossHealthBarProps = { boss: NonNullable<BattleSnapshot['boss']> }

export const BossHealthBar = ({ boss: { name, hp, maxHp, alive, corporationName, accent } }: BossHealthBarProps) => {
  return <section className="boss-health" aria-label={`Босс ${name}`}>
    <div className="boss-health-heading">
      <span style={{ color: accent }}>{corporationName} · БОСС</span>
      <b>{name}</b>
      <span>{alive ? `${Math.ceil(hp)} / ${Math.ceil(maxHp)}` : 'УНИЧТОЖЕН'}</span>
    </div>
    <div className="boss-health-track" role="progressbar" aria-label={`Здоровье босса ${name}`} aria-valuemin={0} aria-valuemax={maxHp} aria-valuenow={hp}>
      <div className="boss-health-fill" style={{ width: `${maxHp > 0 ? hp / maxHp * 100 : 0}%`, backgroundColor: accent }} />
    </div>
  </section>
}
