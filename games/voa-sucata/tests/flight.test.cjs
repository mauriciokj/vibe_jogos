const assert = require('node:assert/strict')
const test = require('node:test')
const Flight = require('../flight')
const standard = Flight.stats({body:0, wing:0, tail:0})
const neutral = {steer:0, pull:0}

function simulate(parts, cursor, input = () => neutral) {
  const s = Flight.initial()
  s.cursor = cursor
  Flight.push(s, parts)
  const events = []
  for (let i = 0; i < 120 * 35; i++) {
    const event = Flight.step(s, parts, input(s), 1 / 120)
    if (event) events.push(event)
    if (event === 'takeoff') {
      assert.equal(s.air, 0)
      assert.equal(s.x, 0)
      assert.equal(s.y, Flight.ramp(0))
    }
    if (event === 'result') break
    assert.ok(Number.isFinite(s.y) && Math.abs(s.z) <= 13.5)
  }
  assert.equal(events[0], 'takeoff')
  assert.deepEqual(events.slice(-2), ['splash','result'])
  assert.ok(s.air > 0 && s.x > 0)
  return s
}

test('O cronômetro só conta o voo, e o impulso no verde aumenta o tempo no ar', () => {
  const weak = simulate(standard, 0)
  const strong = simulate(standard, .5)
  assert.equal(weak.power, 0)
  assert.equal(strong.power, 1)
  assert.ok(strong.air > weak.air)
  assert.ok(strong.hit >= 1)
  const air = strong.air
  Flight.step(strong, standard, neutral, 1/120)
  assert.equal(strong.air, air)
})

test('As 27 montagens têm parâmetros distintos e completam voos com e sem controle', () => {
  const setups = new Set()
  for (const body of [0,1,2]) for (const wing of [0,1,2]) for (const tail of [0,1,2]) {
    const parts = Flight.stats({body, wing, tail})
    setups.add(JSON.stringify(parts))
    for (const cursor of [0,.2,.5]) {
      simulate(parts, cursor)
      for (const pull of [-1,0,1]) {
        const flight = simulate(parts, cursor, () => ({pull,steer:1}))
        assert.ok(flight.z > 0)
      }
    }
  }
  assert.equal(setups.size, 27)
})

test('Puxar continuamente causa estol e uma curva para a esquerda reduz z', () => {
  const flight = simulate(standard,.5,()=>({pull:1,steer:-1}))
  assert.ok(flight.warn)
  assert.ok(flight.z < 0)
  assert.ok(flight.air < simulate(standard,.5).air)
})

test('Todos os aros são alcançáveis no mesmo voo com as peças iniciais', () => {
  const flight = simulate(standard, .5, s => {
    const gate = Flight.gates[s.next]
    if (!gate) return neutral
    const dz = gate[2] - s.z - .25*s.vz - 2.3*s.roll
    const dy = gate[1] - (s.y + 1.22 + .5*s.vy)
    return {steer: Math.abs(dz) > .3 ? Math.sign(dz) : 0, pull: dy < -.85 ? -1 : dy > 2.3 ? 1 : 0}
  })
  assert.equal(flight.hit, Flight.gates.length)
  assert.ok(flight.x > Flight.gates.at(-1)[0])
})
