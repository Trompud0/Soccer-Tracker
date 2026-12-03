import request from 'supertest';
import app from '../server.js';
import { query, pool } from '../db.js';

describe('Favorites Endpoints (/api/favorites)', () => {
    let authToken;
    const testUser = {
        username: 'fav_tester',
        email: 'fav_tester@soccer.com',
        password: 'TestPassword123!'
    };

    const sampleTeam = {
        team_id: 42,
        team_name: 'Arsenal',
        team_logo_url: 'https://api-sports.io'
    };

    beforeAll(async () => {
        // Clean up any leftover test user (CASCADE automatically deletes their followed_teams!)
        await query('DELETE FROM users WHERE email = $1', [testUser.email]);

        // 1. Register the test user
        await request(app).post('/api/auth/register').send(testUser);

        // 2. Log in to grab a real JWT token
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: testUser.password });

        authToken = loginRes.body.token;
    });

    afterAll(async () => {
        await query('DELETE FROM users WHERE email = $1', [testUser.email]);
        await pool.end();
    });

    // TEST 1: Security Check (No Token)
    it('should block unauthenticated requests with 401', async () => {
        const res = await request(app).get('/api/favorites');
        expect(res.statusCode).toEqual(401);
    });

    // TEST 2: Follow a Team (POST)
    it('should allow a logged-in user to follow a team', async () => {
        // TODO 1: Send a POST request to '/api/favorites'
        const res = await request(app) 
          .post('/api/favorites')
          .set('Authorization', `Bearer ${authToken}`)
          .send(sampleTeam);
        // Attach `.set('Authorization', `Bearer ${authToken}`)` and `.send(sampleTeam)`

        expect(res.statusCode).toEqual(201);
        expect(res.body.team_name).toBe('Arsenal');
    });

    // TEST 3: Prevent Duplicate Follows
    it('should reject following the same team twice', async () => {
        const res = await request(app)
            .post('/api/favorites')
            .set('Authorization', `Bearer ${authToken}`)
            .send(sampleTeam);

        expect(res.statusCode).toEqual(400);
        expect(res.body.error).toBe('You are already following this team.');
    });

    // TEST 4: Get Followed Teams & Unfollow (GET + DELETE)
    it('should fetch followed teams and then delete one', async () => {
        // TODO 2: Send a GET request to '/api/favorites' with the Authorization header
        // Verify `res.statusCode` is 200 and `res.body.length` is 1.
        const getFollowed = await request(app)
          .get('/api/favorites')
          .set('Authorization', `Bearer ${authToken}`);

        expect(getFollowed.statusCode).toEqual(200);
        expect(getFollowed.body.length).toBe(1);
        

        const unfollowRes = await request(app)
          .delete(`/api/favorites/${sampleTeam.team_id}`)
          .set('Authorization', `Bearer ${authToken}`);

        expect(unfollowRes.statusCode).toEqual(200);
        // TODO 3: Send a DELETE request to `/api/favorites/${sampleTeam.team_id}` with the Authorization header
        // Verify `deleteRes.statusCode` is 200!
    });
});
