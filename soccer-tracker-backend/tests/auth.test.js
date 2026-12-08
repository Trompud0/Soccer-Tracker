import app from "../server";
import request from "supertest";
import { query, pool } from "../db";


describe('Authentication Endpoints', () => {
    const testUser = {
        username: 'jest_tester',
        email: 'jest@soccer.com',
        password: 'TestPassword123!'
    };

    // Clean up our test user before and after running tests so Postbird stays clean
    beforeAll(async () => {
        await query('DELETE FROM users WHERE email = $1', [testUser.email]);
    });

    afterAll(async () => {
        await query('DELETE FROM users WHERE email = $1', [testUser.email]);
        await pool.end();
    });

    // Test Successful Registration
    it('should register a new user and return 201, as well as a JWT token', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.statusCode).toEqual(201);
        expect(res.body.user).toHaveProperty('id');
        expect(res.body.user.email).toBe(testUser.email);
        expect(res.body).toHaveProperty('token');
    });

    // Test Reject Duplicate Registration
    it('should block registering with an existing email', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.statusCode).toEqual(400);
        expect(res.body.error).toBe('Username or email is already taken.');
    });

    // Test Successful Login & JWT Generation
    it('should log in an existing user and return a JWT token', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: testUser.email,
                password: testUser.password
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('token');
    });
});