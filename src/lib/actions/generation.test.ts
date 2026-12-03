import { updatePlan } from './generation'

const PLAN_ID = '123e4567-e89b-42d3-a456-426614174000'
const planData = { modules: [], total_estimated_cost_cents: 0 }
const mockGetCurrentUser = jest.fn(async () => ({ id: 'professor-id' }))
const mockSave = jest.fn(async () => ({ error: null }))
const mockUpdate = jest.fn(() => ({ eq: mockSave }))

jest.mock('@/lib/auth', () => ({ getCurrentUser: () => mockGetCurrentUser() }))
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const query = {
        eq: () => query,
        single: async () => ({
          data: table === 'generation_plans' ? { course_id: 'course-id', status: 'draft' } : { id: 'course-id' },
          error: null,
        }),
      }
      return { select: () => query, update: mockUpdate }
    },
  }),
}), { virtual: true })
jest.mock('@/lib/utils/slug', () => jest.requireActual('../utils/slug'), { virtual: true })
jest.mock('@muto/shared/generation', () => jest.requireActual('../../../packages/shared/src/generation'), { virtual: true })

beforeEach(() => {
  jest.clearAllMocks()
})

test('saves a valid draft using the shared plan schema', async () => {
  const result = await updatePlan(PLAN_ID, planData, 'Use a worked example.')

  expect(result).toEqual({ success: true })
  expect(mockUpdate).toHaveBeenCalledWith({ plan_data: planData, professor_notes: 'Use a worked example.' })
  expect(mockSave).toHaveBeenCalledWith('id', PLAN_ID)
})

test('rejects invalid plan data before querying the draft', async () => {
  const result = await updatePlan(PLAN_ID, { ...planData, total_estimated_cost_cents: -1 })

  expect(result).toEqual({ success: false, error: 'Number must be greater than or equal to 0' })
  expect(mockGetCurrentUser).not.toHaveBeenCalled()
  expect(mockUpdate).not.toHaveBeenCalled()
})
