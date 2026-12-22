import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import jwt from 'jsonwebtoken';
import passport from 'passport';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

describe('Account exposure and policy gaps (CWE-200, CWE-613, CWE-521, CWE-799)', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'iwa-account-exposure-test-'));
  let sequelize: typeof import('../../src/config/database.js').sequelize;
  let User: typeof import('../../src/models/User.js').User;
  let emailService: typeof import('../../src/services/EmailService.js').emailService;
  let app: express.Express;
  let callerToken: string;
  let disabledToken: string;
  let victimId: string;
  let productId: string;

  beforeAll(async () => {
    process.env.DATABASE_URL = path.join(directory, 'account-exposure.sqlite');
    ({ sequelize } = await import('../../src/config/database.js'));
    ({ User } = await import('../../src/models/User.js'));
    const { Product } = await import('../../src/models/Product.js');
    const { Review } = await import('../../src/models/Review.js');
    ({ emailService } = await import('../../src/services/EmailService.js'));
    const { refreshTokenRepository } = await import('../../src/repositories/RefreshTokenRepository.js');
    const { usersRouter } = await import('../../src/api/v3/users.js');
    const { reviewsRouter } = await import('../../src/api/v3/reviews.js');
    const { siteRouter } = await import('../../src/api/v3/site.js');
    const { userRouter: userWebRouter } = await import('../../src/web/user.js');
    const { configurePassport } = await import('../../src/config/passport.js');
    const { env } = await import('../../src/config/env.js');
    await sequelize.sync({ force: true });

    const caller = await User.create({ username: 'exposure-caller', email: 'caller@example.test' });
    const victim = await User.create({
      username: 'exposure-victim', email: 'victim@example.test',
      password: '$2b$10$syntheticSyntheticSyntheticSyntheticSynthetic12', mfaSecret: 'SYNTHETICMFASECRET',
    });
    const disabled = await User.create({
      username: 'exposure-disabled', email: 'disabled@example.test', enabled: false, locked: true,
    });
    victimId = victim.id;
    callerToken = jwt.sign({ sub: caller.id }, env.jwtSecret, { algorithm: 'HS512' });
    disabledToken = jwt.sign({ sub: disabled.id }, env.jwtSecret, { algorithm: 'HS512' });
    await refreshTokenRepository.create(disabled.id, 'synthetic-disabled-refresh-token');

    const product = await Product.create({ code: 'EXP-1', name: 'Exposure Product', price: 1 } as any);
    productId = product.id;
    await Review.create({ comment: 'Synthetic review', rating: 5, visible: true, productId, userId: victimId } as any);

    configurePassport();
    app = express();
    app.use(express.json());
    app.use(express.urlencoded({ extended: false }));
    app.use((req, _res, next) => { (req as any).session = {}; next(); });
    app.use(passport.initialize());
    app.use('/api/v3/users', usersRouter);
    app.use('/api/v3/reviews', reviewsRouter);
    app.use('/api/v3/site', siteRouter);
    app.use('/user', userWebRouter);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await sequelize?.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  it('VULNERABLE: anonymous product reviews expose the author password hash and MFA secret (CWE-200)', async () => {
    const response = await request(app).get(`/api/v3/reviews?productId=${productId}`);

    expect(response.status).toBe(200);
    expect(response.body.data[0].user.password).toContain('$2b$10$synthetic');
    expect(response.body.data[0].user.mfaSecret).toBe('SYNTHETICMFASECRET');
  });

  it("VULNERABLE: any authenticated user can read another user's password hash and MFA secret (CWE-200, CWE-639)", async () => {
    const response = await request(app).get(`/api/v3/users/${victimId}`)
      .set('Authorization', `Bearer ${callerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.password).toContain('$2b$10$synthetic');
    expect(response.body.data.mfaSecret).toBe('SYNTHETICMFASECRET');
  });

  it('VULNERABLE: disabled and locked accounts keep using bearer and refresh tokens (CWE-613)', async () => {
    const bearer = await request(app).get(`/api/v3/users/${victimId}`)
      .set('Authorization', `Bearer ${disabledToken}`);
    expect(bearer.status).toBe(200);

    const refresh = await request(app).post('/api/v3/site/refresh-token')
      .send({ refreshToken: 'synthetic-disabled-refresh-token' });
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.token).toEqual(expect.any(String));
  });

  it('VULNERABLE: web registration accepts a one-character password (CWE-521)', async () => {
    vi.spyOn(emailService, 'sendVerification').mockResolvedValue(undefined as any);
    const response = await request(app).post('/user/register').type('form').send({
      username: 'weak-password-user', email: 'weak@example.test', password: 'a', firstName: 'Weak', lastName: 'Password',
    });

    expect(response.status).toBe(302);
    expect(await User.findOne({ where: { username: 'weak-password-user' } })).not.toBeNull();
  });

  it('VULNERABLE: anonymous callers can make the platform email arbitrary recipients repeatedly (CWE-799)', async () => {
    const sendEmail = vi.spyOn(emailService, 'sendEmail').mockResolvedValue(undefined as any);
    for (let i = 0; i < 5; i++) {
      const response = await request(app).post('/api/v3/site/subscribe-user').send({ email: 'victim@example.test' });
      expect(response.status).toBe(200);
    }

    expect(sendEmail).toHaveBeenCalledTimes(5);
    expect(sendEmail).toHaveBeenCalledWith('victim@example.test', 'Subscription confirmed', expect.any(String));
  });
});
