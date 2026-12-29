import express from 'express';
import { requireUser } from '../../middleware/requireUser';
import { validateBody } from '../../middleware/validateBody';
import { addResultSchema, createWodSchema } from './schemas';
import { listWods, createWod, deleteWod, addResult, deleteResult } from './wods';

const router = express.Router();

router.use(requireUser);

router.get('/', listWods);
router.post('/', validateBody(createWodSchema), createWod);
router.delete('/:id', deleteWod);

router.post('/:id/results', validateBody(addResultSchema), addResult);
router.delete('/:id/results/:resultId', deleteResult);

export default router;
