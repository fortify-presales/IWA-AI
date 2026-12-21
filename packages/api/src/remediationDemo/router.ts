import { Router, Request, Response, NextFunction } from 'express';
import { lookupUserForRemediationDemo } from './SqlInjectionTarget.js';
import { fetchTemplateForRemediationDemo } from './SsrfTarget.js';

const router = Router();

router.get('/sql-injection', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await lookupUserForRemediationDemo(req);
    res.json({ status: 'success', data: rows });
  } catch (err) { next(err); }
});

router.post('/ssrf', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const content = await fetchTemplateForRemediationDemo(req);
    res.type('text/plain').send(content);
  } catch (err) { next(err); }
});

export { router as remediationDemoRouter };
