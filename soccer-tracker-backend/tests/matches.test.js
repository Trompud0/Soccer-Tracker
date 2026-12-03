import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../server.js';
import { query, pool } from '../db.js';

describe('Matches Cache Endpoint (/api/matches/:fixtureId)', () => {
    const testFixtureId = 999999; // Fake ID so we don't collide with real cached games

    // Fake API-Football JSON payload
    const mockApiPayload = {
        response: [
            {
                fixture: { id: testFixtureId, status: { short: '1H' } },
                teams: {
                    home: { id: 42, name: 'Arsenal' },
                    away: { id: 49, name: 'Chelsea' }
                },
                goals: { home: 1, away: 0 }
            }
        ]
    };

    beforeAll(async () => {
        await query('DELETE FROM match_cache WHERE fixture_id = $1', [testFixtureId]);

        // Replace real global.fetch with a Jest mock function
        global.fetch = jest.fn(() =>
            Promise.resolve({
                json: () => Promise.resolve(mockApiPayload)
            })
        );
    });

    afterAll(async () => {
        await query('DELETE FROM match_cache WHERE fixture_id = $1', [testFixtureId]);
        jest.restoreAllMocks();
        await pool.end();
    });

    it('should fetch from API on first request and serve from Postbird cache on second request', async () => {
        // 1st Request -> Cache miss, must call global.fetch
        const firstRes = await request(app).get(`/api/matches/${testFixtureId}`);
        expect(firstRes.statusCode).toEqual(200);
        expect(firstRes.body.source).toBe('api');
        expect(global.fetch).toHaveBeenCalledTimes(1);

        // TODO: Make a 2nd request to `/api/matches/${testFixtureId}` right away!
        // Assert that:
        // 1. `secondRes.statusCode` is 200
        // 2. `secondRes.body.source` is 'cache'
        // 3. `global.fetch` was STILL only called 1 time total (`expect(global.fetch).toHaveBeenCalledTimes(1)`)!
        const secondRes = await request(app).get(`/api/matches/${testFixtureId}`);
        expect(secondRes.statusCode).toEqual(200);
        expect(secondRes.body.source).toBe('cache');
        expect(global.fetch).toHaveBeenCalledTimes(1);
    });
});
