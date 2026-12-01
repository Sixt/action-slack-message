import nock from 'nock';
import { updateMessage } from '../src/update-message';

beforeAll(() => {
  nock.disableNetConnect();
});

afterAll(() => {
  nock.cleanAll();
  nock.enableNetConnect();
});

describe('updateMessage', () => {
  test('replaces the message found by channel and ts', async () => {
    nock('https://slack.com', {
      reqheaders: {
        authorization: 'Bearer xoxb-token',
      },
    })
      .post('/api/chat.update', body => {
        expect(body).toMatchObject({ channel: 'C123', ts: '1234.5678', text: 'done' });
        expect(body).not.toHaveProperty('blocks');
        return true;
      })
      .reply(200, { ok: true, ts: '1234.5678', channel: 'C123' });

    await updateMessage({ token: 'xoxb-token', channel: 'C123', ts: '1234.5678', text: 'done' });
  });

  test('includes blocks when provided', async () => {
    nock('https://slack.com')
      .post('/api/chat.update', body => {
        expect(body.blocks).toHaveLength(1);
        expect(body.blocks[0].type).toBe('section');
        return true;
      })
      .reply(200, { ok: true });

    await updateMessage({
      token: 'xoxb-token',
      channel: 'C123',
      ts: '1234.5678',
      text: 'done',
      blocks: [{ type: 'section', text: { type: 'mrkdwn', text: 'hi' } }],
    });
  });

  test('throws on Slack API error', async () => {
    nock('https://slack.com').post('/api/chat.update').reply(200, { ok: false, error: 'message_not_found' });

    await expect(updateMessage({ token: 'xoxb-token', channel: 'C123', ts: '1', text: 'hi' })).rejects.toThrow(
      'Slack API error: message_not_found',
    );
  });
});
