import corporations from '../data/corporations/corporations.json'

type CorporationIdentityProps = { corporationId: keyof typeof corporations }

export const CorporationIdentity = ({ corporationId }: CorporationIdentityProps) => {
  const { name, ambassador, emblem, accent, ideology, specialization, combatIdentity, technologyDirections } = corporations[corporationId]

  return <div className="corporation-identity" style={{ borderColor: accent }}>
    <span className="corporation-emblem" aria-hidden="true" style={{ color: accent }}>{emblem}</span>
    <strong>{name} / {ambassador}</strong>
    <span>{specialization} · {combatIdentity}</span>
    <p>{ideology}</p>
    <small>{technologyDirections.join(' · ')}</small>
  </div>
}
