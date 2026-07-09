import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/v1/health (GET) is public and returns ok', () => {
    return request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
      });
  });

  it('/api/v1/patients (GET) requires auth', () => {
    return request(app.getHttpServer()).get('/api/v1/patients').expect(401);
  });

  it('registers, logs in, and creates a patient + prediction end-to-end', async () => {
    const email = `e2e-${Date.now()}@example.com`;

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ name: 'Dr. Test User', email, password: 'Password123!' })
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'Password123!' })
      .expect(200);

    const token = loginRes.body.accessToken;
    expect(token).toBeDefined();

    const predictRes = await request(app.getHttpServer())
      .post('/api/v1/predictions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'John Doe',
        age: 55,
        sex: 'male',
        bmi: 26,
        smokingStatus: 'current',
        packYears: 20,
        biomassExposure: false,
        occupationalDust: false,
        dyspnoeaGrade: 1,
        chronicCough: true,
        sputumProduction: false,
        wheezingHistory: false,
        cardiovascularDisease: false,
        diabetesMellitus: false,
        priorRespiratoryInfection: false,
      })
      .expect(201);

    expect(predictRes.body.riskScore).toBeGreaterThanOrEqual(0);
    expect(predictRes.body.riskLevel).toBeDefined();
    expect(predictRes.body.featureContributions.length).toBeGreaterThan(0);
  });

  it('audio analyze returns 503 MODEL_NOT_READY when unconfigured', async () => {
    const email = `e2e-audio-${Date.now()}@example.com`;
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ name: 'Dr. Audio Test', email, password: 'Password123!' })
      .expect(201);
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'Password123!' })
      .expect(200);
    const token = loginRes.body.accessToken;

    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/respiratory-audio/upload')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('fake-audio-bytes'), {
        filename: 'test.wav',
        contentType: 'audio/wav',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/respiratory-audio/${uploadRes.body.id}/analyze`)
      .set('Authorization', `Bearer ${token}`)
      .expect(503)
      .expect((res) => {
        expect(res.body.code).toBe('MODEL_NOT_READY');
      });
  });
});
