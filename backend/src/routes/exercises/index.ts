import express from 'express'
import { requireUser } from '../../middleware/requireUser'
import { validateBody } from '../../middleware/validateBody'
import { validateObjectId } from '../../middleware/validateObjectId'
import { getAnalyticsByName } from './analytics'
import { updateEntry, deleteEntry, logEntries } from './entries'
import { listExercises, getExercise, logWeight, deleteExercise } from './exercises'
import { logWeightSchema, updateEntrySchema, logEntriesSchema } from './schemas'

const router = express.Router()

router.use(requireUser)
router.param('entryId', validateObjectId)

// Analytics — must be registered before /:name to avoid shadowing
router.get('/analytics/:name', getAnalyticsByName)

// Exercise CRUD
router.get('/', listExercises)
router.get('/:name', getExercise)
router.post('/', validateBody(logWeightSchema), logWeight)
router.delete('/:name', deleteExercise)

// Entry CRUD
router.post('/:name/entries', validateBody(logEntriesSchema), logEntries)
router.put('/:name/entries/:entryId', validateBody(updateEntrySchema), updateEntry)
router.delete('/:name/entries/:entryId', deleteEntry)

export default router
