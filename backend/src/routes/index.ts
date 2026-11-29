import { Router } from 'express';

import { authRouter } from './auth';
import { contactsRouter } from './contacts';
import { healthDaysRouter } from './health-days';
import { medicinesRouter } from './medicines';
import { meRouter } from './me';

// Todas as rotas de negócio ficam sob /api/v1.
export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/me', meRouter);
apiRouter.use('/medicines', medicinesRouter);
apiRouter.use('/health', healthDaysRouter);
apiRouter.use('/contacts', contactsRouter);
