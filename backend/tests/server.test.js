jest.mock('pg', () => {
  const mPool = { query: jest.fn() };
  return { Pool: jest.fn(() => mPool) };
});

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app, pool } = require('../server');

const JWT_SECRET = process.env.JWT_SECRET || 'super-tajny-klucz-inzynierski-2026';

describe('TaskFlow Backend API - Testy jednostkowe', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('GET /api/health zwraca status OK i czas z bazy', async () => {
    pool.query.mockResolvedValueOnce({
      rows: [{ now: '2026-12-09T12:00:00.000Z' }],
    });

    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
    expect(res.body.db_time).toBeDefined();
  });

  test('GET /api/tasks bez tokenu JWT zwraca 401 Unauthorized', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.statusCode).toBe(401);
    expect(res.body.error).toMatch(/Wymagane logowanie/i);
  });

  test('POST /api/auth/register odrzuca haslo krotsze niz 6 znakow (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'Tester',
      email: 'tester@example.com',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/co najmniej 6/i);
  });

  test('POST /api/auth/register tworzy uzytkownika i zwraca token JWT (201)', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [] }) // brak istniejącego konta
      .mockResolvedValueOnce({
        rows: [{ id: 1, username: 'Dorian', email: 'dorian@test.pl' }],
      });

    const res = await request(app).post('/api/auth/register').send({
      username: 'Dorian',
      email: 'dorian@test.pl',
      password: 'haslo12345',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('dorian@test.pl');
  });

  test('POST /api/tasks z poprawnym JWT tworzy nowe zadanie (201)', async () => {
    const token = jwt.sign({ id: 1, username: 'Dorian', email: 'dorian@test.pl' }, JWT_SECRET);
    pool.query.mockResolvedValueOnce({
      rows: [
        {
          id: 10,
          title: 'Konfiguracja Trivy',
          description: 'Skanowanie obrazow Docker',
          status: 'todo',
          priority: 'high',
          user_id: 1,
        },
      ],
    });

    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Konfiguracja Trivy',
        description: 'Skanowanie obrazow Docker',
        priority: 'high',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('Konfiguracja Trivy');
    expect(res.body.priority).toBe('high');
  });

  test('GET /api/tasks z poprawnym JWT zwraca liste zadan uzytkownika (200)', async () => {
    const token = jwt.sign({ id: 1, username: 'Dorian', email: 'dorian@test.pl' }, JWT_SECRET);
    pool.query.mockResolvedValueOnce({
      rows: [
        { id: 10, title: 'Zadanie 1', status: 'todo', priority: 'medium' },
        { id: 11, title: 'Zadanie 2', status: 'done', priority: 'low' },
      ],
    });

    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});
