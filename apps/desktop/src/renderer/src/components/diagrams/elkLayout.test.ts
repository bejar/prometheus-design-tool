import { describe, expect, it } from 'vitest'
import { layoutSpacing } from './elkLayout'

describe('layoutSpacing', () => {
  it('returns the hierarchical default', () => {
    expect(layoutSpacing('hierarchical')).toEqual({
      nodeSpacing: '40',
      layerSpacing: '70'
    })
  })

  it('tightens spacing for compact', () => {
    expect(layoutSpacing('compact')).toEqual({
      nodeSpacing: '24',
      layerSpacing: '50'
    })
  })

  it('expands spacing for spread', () => {
    expect(layoutSpacing('spread')).toEqual({
      nodeSpacing: '60',
      layerSpacing: '110'
    })
  })
})
