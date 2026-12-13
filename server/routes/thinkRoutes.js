import { Router } from 'express';
import {
  challengeIdea,
  createChallengerArgument,
  createCreatorArgument,
  createJudgeVerdict,
  getThinkAnalysis,
  getThinkHistory
} from '../controllers/thinkController.js';

const router = Router();
router.post('/challenge', challengeIdea);
router.post('/creator', createCreatorArgument);
router.post('/challenger', createChallengerArgument);
router.post('/judge', createJudgeVerdict);
router.get('/history', getThinkHistory);
router.get('/:id', getThinkAnalysis);

export default router;
