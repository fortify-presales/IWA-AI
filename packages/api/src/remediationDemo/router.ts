import { Router, Request, Response, NextFunction } from 'express';
import { lookupUserForRemediationDemo } from './SqlInjectionTarget.js';
import { pingHostForRemediationDemo } from './CommandInjectionTarget.js';

const router = Router();

router.get('/sql-injection', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await lookupUserForRemediationDemo(req);
    res.json({ status: 'success', data: rows });
  } catch (err) { next(err); }
});

router.get('/command-injection', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const output = await pingHostForRemediationDemo(req);
    res.type('text/plain').send(output);
  } catch (err) { next(err); }
});

export { router as remediationDemoRouter };
