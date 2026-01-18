import { Router } from 'express';
import { processPlaylist } from '../controllers/playlist.controller';

const router = Router();

router.post('/summarize', processPlaylist);

export default router;
