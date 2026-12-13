import { expect, it, vi } from 'vitest'
import { stage } from '../../server/startup.js'

it('bounds a pending initialization and identifies the affected model', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(()=>{})
  try {
    await expect(stage('model VisitSlot', () => new Promise(()=>{}), 25))
      .rejects.toMatchObject({code:'ETIMEDOUT'})
    expect(error).toHaveBeenCalledWith('[startup]', 'model VisitSlot', 'failed', 'ETIMEDOUT', 'Deadline exceeded')
  } finally { error.mockRestore() }
})
it('reports index conflicts without printing sensitive error details', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(()=>{})
  try {
    const conflict = Object.assign(Error('private record value'), { code:85 })
    await expect(stage('model User', () => { throw conflict })).rejects.toBe(conflict)
    expect(error).toHaveBeenCalledWith('[startup]', 'model User', 'failed', 85, 'Index options conflict')
  } finally { error.mockRestore() }
})
