import { useEffect, useMemo, useState } from 'react'
import './MandatExplorer.css'

const API_URL = import.meta.env.VITE_API_URL

const optionsFor = (rows, key) => [...new Set(rows.map((r) => r[key]))].sort()

const money = (n) =>
  n.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' })

const COLUMNS = [
  { key: 'code_mandat', label: 'Code' },
  { key: 'titre', label: 'Titre' },
  { key: 'statut', label: 'Statut' },
  { key: 'montant_total_ht', label: 'Montant', numeric: true },
  { key: 'date_soumission', label: 'Soumission' },
]

// type-to-filter dropdown; replaces the native <select>
function Combobox({ label, value, options, onChange, disabled }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const shown = options.filter((o) =>
    o.toLowerCase().includes(query.toLowerCase())
  )

  const select = (option) => {
    onChange(option)
    setQuery('')
    setOpen(false)
  }

  return (
    <div className="combobox">
      <label>{label}</label>
      <input
        type="text"
        disabled={disabled}
        placeholder={disabled ? 'Choisir en amont…' : 'Rechercher…'}
        value={open ? query : value}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          setQuery('')
        }}
        onChange={(e) => setQuery(e.target.value)}
      />
      {open && (
        <ul className="options">
          {shown.length === 0 && <li className="none">Aucun résultat</li>}
          {shown.map((o) => (
            <li
              key={o}
              // mousedown fires before blur, so the click still registers
              onMouseDown={(e) => {
                e.preventDefault()
                select(o)
              }}
            >
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function MandatExplorer() {
  const [mandats, setMandats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [client, setClient] = useState('')
  const [responsable, setResponsable] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState({ key: 'code_mandat', dir: 'asc' })

  useEffect(() => {
    fetch(`${API_URL}/mandats`)
      .then((res) => res.json())
      .then(setMandats)
      .catch(() => setError('Impossible de joindre le serveur.'))
      .finally(() => setLoading(false))
  }, [])

  // options still cascade: each control draws from what the previous one left
  const afterClient = client
    ? mandats.filter((m) => m.client_nom === client)
    : mandats
  const afterResponsable = responsable
    ? afterClient.filter((m) => m.responsable === responsable)
    : afterClient
  const filtered = type
    ? afterResponsable.filter((m) => m.type_mandat === type)
    : afterResponsable

  const results = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key)
    const factor = sort.dir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) =>
      col.numeric
        ? (a[sort.key] - b[sort.key]) * factor
        : a[sort.key].localeCompare(b[sort.key], 'fr') * factor
    )
  }, [filtered, sort])

  const toggleSort = (key) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    )

  // clearing a step also clears everything downstream of it
  const clear = (step) => {
    if (step === 'client') setClient('')
    if (step === 'client' || step === 'responsable') setResponsable('')
    setType('')
  }

  const chips = [
    { step: 'client', value: client },
    { step: 'responsable', value: responsable },
    { step: 'type', value: type },
  ].filter((c) => c.value)

  const total = results.reduce((sum, m) => sum + m.montant_total_ht, 0)

  if (error) return <p className="error">{error}</p>

  return (
    <section className="explorer">
      <h2>Explorateur de mandats</h2>

      <div className="filters">
        <Combobox
          label="Client"
          value={client}
          options={optionsFor(mandats, 'client_nom')}
          onChange={(v) => {
            setClient(v)
            setResponsable('')
            setType('')
          }}
        />
        <Combobox
          label="Responsable"
          value={responsable}
          disabled={!client}
          options={optionsFor(afterClient, 'responsable')}
          onChange={(v) => {
            setResponsable(v)
            setType('')
          }}
        />
        <Combobox
          label="Type de mandat"
          value={type}
          disabled={!responsable}
          options={optionsFor(afterResponsable, 'type_mandat')}
          onChange={setType}
        />
      </div>

      {chips.length > 0 && (
        <div className="chips">
          {chips.map((c) => (
            <button key={c.step} onClick={() => clear(c.step)}>
              {c.value} <span aria-hidden="true">✕</span>
            </button>
          ))}
          <button className="reset" onClick={() => clear('client')}>
            Tout effacer
          </button>
        </div>
      )}

      {loading ? (
        <div className="skeleton">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bar" />
          ))}
        </div>
      ) : (
        <>
          <p className="summary">
            {results.length} mandat{results.length === 1 ? '' : 's'} ·{' '}
            {money(total)}
          </p>

          {results.length === 0 ? (
            <p className="hint">Aucun mandat ne correspond à ces critères.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {COLUMNS.map((c) => (
                      <th
                        key={c.key}
                        className={c.numeric ? 'num' : undefined}
                        onClick={() => toggleSort(c.key)}
                      >
                        {c.label}
                        <span className="arrow">
                          {sort.key === c.key
                            ? sort.dir === 'asc'
                              ? '▲'
                              : '▼'
                            : '↕'}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((m) => (
                    <tr key={m.code_mandat}>
                      <td>{m.code_mandat}</td>
                      <td className="titre">{m.titre}</td>
                      <td>
                        <span
                          className={`statut s-${m.statut.replace(/\s/g, '-')}`}
                        >
                          {m.statut}
                        </span>
                      </td>
                      <td className="num">{money(m.montant_total_ht)}</td>
                      <td>{m.date_soumission}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default MandatExplorer

