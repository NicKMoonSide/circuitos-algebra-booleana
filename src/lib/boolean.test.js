import assert from 'node:assert/strict'
import { parse, buildGraph, truthTable } from './boolean.js'

const outs = (s) => truthTable(buildGraph(parse(s))).map((r) => +r.out).join('')

assert.equal(outs('A·B'), '0001')
assert.equal(outs('A+B'), '0111')
assert.equal(outs('AB'), '0001')
assert.equal(outs("A'"), '10')
assert.equal(outs('!(A&B)'), '1110')
assert.equal(outs('A⊕B'), '0110')
assert.equal(outs('A+BC'), '00011111')
assert.equal(outs("AB+A'B'"), '1001')
assert.equal(outs("(A+B)(A'+C)"), '00110101')
assert.equal(outs('A XOR B'), '0110')
assert.throws(() => parse('A+'), SyntaxError)
assert.throws(() => parse('(A+B'), SyntaxError)
assert.throws(() => parse('A$B'), SyntaxError)
console.log('OK')

