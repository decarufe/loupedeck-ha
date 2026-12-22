import { describe, it, expect } from 'vitest'
import { canPlace, isDimmable, isNumeric, isPositionable, type EntityInfo } from '../../src/shared/placement.js'
import { placeOnTile } from '../../src/shared/tiles.js'

function ent(o: Partial<EntityInfo>): EntityInfo {
  return { entityId: 'x.y', name: 'Test', domain: 'light', areaName: null, state: 'on', dimmable: true, deviceClass: null, icon: null, ...o }
}

describe('isDimmable', () => {
  it('lit les modes de couleur', () => {
    expect(isDimmable({ supported_color_modes: ['onoff'] })).toBe(false)
    expect(isDimmable({ supported_color_modes: ['brightness'] })).toBe(true)
    expect(isDimmable({ supported_color_modes: ['onoff', 'color_temp'] })).toBe(true)
  })
  it('une lampe éteinte (brightness null) sans modes n\'est pas gradable', () => {
    expect(isDimmable({ brightness: null })).toBe(false)
    expect(isDimmable({})).toBe(false)
  })
  it('brightness numérique implique gradable', () => {
    expect(isDimmable({ brightness: 128 })).toBe(true)
  })
})

describe('canPlace', () => {
  it('key', () => {
    expect(canPlace('key', ent({ domain: 'switch' })).ok).toBe(true)
    expect(canPlace('key', ent({ domain: 'light' })).ok).toBe(true)
    const r = canPlace('key', ent({ domain: 'sensor' }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(0)
  })
  it('dimmer', () => {
    expect(canPlace('dimmer', ent({ domain: 'light', dimmable: true })).ok).toBe(true)
    expect(canPlace('dimmer', ent({ domain: 'light', dimmable: false })))
      .toEqual({ ok: false, reason: "Cette lumière n'est pas gradable : placez-la sur une touche centrale." })
    expect(canPlace('dimmer', ent({ domain: 'switch' })).ok).toBe(false)
  })
  it('climate, sensor, weather, camera', () => {
    expect(canPlace('climate', ent({ domain: 'climate' })).ok).toBe(true)
    expect(canPlace('climate', ent({ domain: 'light' })).ok).toBe(false)
    expect(canPlace('sensor', ent({ domain: 'sensor', deviceClass: 'temperature' })).ok).toBe(true)
    expect(canPlace('sensor', ent({ domain: 'sensor', deviceClass: 'humidity' })).ok).toBe(false)
    expect(canPlace('sensor', ent({ domain: 'light' })).ok).toBe(false)
    expect(canPlace('weather', ent({ domain: 'weather' })).ok).toBe(true)
    expect(canPlace('weather', ent({ domain: 'light' })).ok).toBe(false)
    expect(canPlace('camera', ent({ domain: 'camera' })).ok).toBe(true)
    expect(canPlace('camera', ent({ domain: 'light' })).ok).toBe(false)
  })
  it('alert_accepts_only_binary_sensors', () => {
    expect(canPlace('alert', ent({ domain: 'binary_sensor' }))).toEqual({ ok: true })
    expect(canPlace('alert', ent({ domain: 'light' }))).toEqual({ ok: false, reason: 'Une alerte accepte seulement un capteur tout ou rien (binary_sensor).' })
  })

  it('types de touche Bouton custom', () => {
    expect(canPlace('toggle', ent({ domain: 'input_boolean' })).ok).toBe(true)
    expect(canPlace('toggle', ent({ domain: 'sensor' })).ok).toBe(false)
    expect(canPlace('action', ent({ domain: 'scene' })).ok).toBe(true)
    expect(canPlace('action', ent({ domain: 'script' })).ok).toBe(true)
    expect(canPlace('action', ent({ domain: 'light' })).ok).toBe(false)
    expect(canPlace('state', ent({ domain: 'binary_sensor' })).ok).toBe(true)
    expect(canPlace('state', ent({ domain: 'sensor' })).ok).toBe(false)
    expect(canPlace('value', ent({ domain: 'sensor', state: 'Recyclage' })).ok).toBe(true)
    expect(canPlace('graph', ent({ domain: 'sensor', state: '21.4' })).ok).toBe(true)
    expect(canPlace('graph', ent({ domain: 'sensor', state: 'unavailable', unit: 'W' })).ok).toBe(true)
    expect(canPlace('graph', ent({ domain: 'sensor', state: 'Recyclage' })).ok).toBe(false)
  })
  it('isNumeric', () => {
    expect(isNumeric(ent({ domain: 'sensor', state: '-3.5' }))).toBe(true)
    expect(isNumeric(ent({ domain: 'binary_sensor', state: '1' }))).toBe(false)
  })
})

describe('Store (cover)', () => {
  const store = (o: Partial<EntityInfo> = {}) => ent({ entityId: 'cover.store', name: 'Store', domain: 'cover', state: 'open', dimmable: false, positionable: true, ...o })

  it('isPositionable lit SET_POSITION dans supported_features', () => {
    expect(isPositionable({ supported_features: 15 })).toBe(true)
    expect(isPositionable({ supported_features: 4 })).toBe(true)
    expect(isPositionable({ supported_features: 3 })).toBe(false)
    expect(isPositionable({})).toBe(false)
  })
  it('canPlace cover', () => {
    expect(canPlace('cover', store())).toEqual({ ok: true })
    expect(canPlace('cover', store({ positionable: false }))).toEqual({ ok: false, reason: 'Ce store ne règle pas sa position.' })
    expect(canPlace('cover', store({ positionable: undefined }))).toEqual({ ok: false, reason: 'Ce store ne règle pas sa position.' })
    expect(canPlace('cover', ent({ domain: 'light' }))).toEqual({ ok: false, reason: 'Un store accepte seulement une entité cover.' })
  })
  it('placeOnTile : bande latérale → Store, touche centrale → refus', () => {
    expect(placeOnTile(store(), 'strip', null)).toEqual({ ok: true, tile: { kind: 'cover', entityId: 'cover.store' } })
    expect(placeOnTile(store(), 'key', null)).toEqual({ ok: false, reason: 'Store ne peut pas aller sur une touche centrale.' })
    expect(placeOnTile(store({ positionable: false }), 'strip', null)).toEqual({ ok: false, reason: 'Store ne peut pas aller sur une bande latérale.' })
  })
  it('placeOnTile : une lumière gradable sur une bande reste un Gradateur', () => {
    expect(placeOnTile(ent({ entityId: 'light.a', dimmable: true }), 'strip', null)).toEqual({ ok: true, tile: { kind: 'dimmer', entityId: 'light.a' } })
  })
})
