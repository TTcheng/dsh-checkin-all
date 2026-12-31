// 钉住 MiniMax 签到的第二个真问题：网关 2026-12-30 起要求 `client=desktop` 查询参数。
// 少了它，claim 会回 HTTP 200 + claim_result=2，但那是合成响应（expire_at_ms = now + 30 天），积分不入账。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claim, fetchPanel } from '../lib/signin.js'

function jsonResponse(body) {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
}

test('claim 必须带 client=desktop（少了就只回合成响应，不入账）', async () => {
  const realFetch = globalThis.fetch
  let seen = null
  globalThis.fetch = async (url, init = {}) => {
    seen = new URL(String(url))
    return jsonResponse({
      base_resp: { status_code: 0 },
      data: { claim_result: 2, claim_id: '1', day_no: 3, points: 400 },
    })
  }
  try {
    await claim({ buildEnv: 'prod', region: 'cn', token: 't', timeZone: 'Asia/Shanghai' })
  } finally {
    globalThis.fetch = realFetch
  }
  assert.equal(seen.pathname, '/minimax-cloud/api/v1/signin/claim')
  assert.equal(seen.searchParams.get('client'), 'desktop', '少了 client=desktop 会被降级成合成响应')
  assert.equal(seen.searchParams.get('timezone_id'), 'Asia/Shanghai')
})

test('status 也带 client=desktop（客户端的 axios 对每个请求都加）', async () => {
  const realFetch = globalThis.fetch
  let seen = null
  globalThis.fetch = async (url, init = {}) => {
    seen = new URL(String(url))
    return jsonResponse({
      base_resp: { status_code: 0 },
      data: { scene: 2, days: [] },
    })
  }
  try {
    await fetchPanel({ buildEnv: 'prod', region: 'cn', token: 't', timeZone: 'Asia/Shanghai' })
  } finally {
    globalThis.fetch = realFetch
  }
  assert.equal(seen.pathname, '/minimax-cloud/api/v1/signin/status')
  assert.equal(seen.searchParams.get('client'), 'desktop')
})
