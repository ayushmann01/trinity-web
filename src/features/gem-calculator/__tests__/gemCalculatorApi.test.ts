import { describe, expect, it } from 'vitest'
import {
  calculatorPath,
  calculatorStatusPath,
  gemCalculatorApi,
} from '@/features/gem-calculator/api/gemCalculatorApi'
import {
  calculatorErrorMessage,
  calculatorFieldErrors,
  isCalculatorNothingToApplyError,
  isCalculatorStaleError,
} from '@/features/gem-calculator/api/errors'
import { baseApi } from '@/shared/api/baseApi'

describe('gemCalculatorApi paths', () => {
  it('matches trinity GET calculator and GET status', () => {
    expect(calculatorPath('proj-1', 15502)).toBe(
      '/projects/proj-1/criteria/15502/calculator',
    )
    expect(calculatorStatusPath('proj-1')).toBe('/projects/proj-1/calculators/status')
  })

  it('matches the planned write paths for save, preview, and apply', () => {
    expect(calculatorPath('proj-1', 15502, '/inputs')).toBe(
      '/projects/proj-1/criteria/15502/calculator/inputs',
    )
    expect(calculatorPath('proj-1', 15502, '/preview')).toBe(
      '/projects/proj-1/criteria/15502/calculator/preview',
    )
    expect(calculatorPath('proj-1', 15502, '/apply')).toBe(
      '/projects/proj-1/criteria/15502/calculator/apply',
    )
  })

  it('registers the five endpoints and cache tags', () => {
    expect(Object.keys(gemCalculatorApi.endpoints).sort()).toEqual([
      'applyCalculator',
      'getCalculator',
      'getCalculatorStatus',
      'previewCalculator',
      'saveCalculatorInputs',
    ])
    expect(baseApi.reducerPath).toBe('api')
  })
})

describe('calculator errors', () => {
  it('reads the { error: { message, details } } envelope after unwrap', () => {
    const stale = { status: 409, data: { message: 'Result is stale' } }
    const nothing = { status: 422, data: { message: 'Nothing to apply' } }
    const badValue = {
      status: 400,
      data: { message: 'Bad values', details: { landscape_natural_m2: 'Must be a number' } },
    }

    expect(isCalculatorStaleError(stale)).toBe(true)
    expect(isCalculatorNothingToApplyError(nothing)).toBe(true)
    expect(calculatorErrorMessage(badValue)).toBe('Bad values')
    expect(calculatorFieldErrors(badValue)).toEqual({
      landscape_natural_m2: 'Must be a number',
    })
  })
})
