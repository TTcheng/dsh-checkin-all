// 钉住灵犀的新凭据来源：WPS Comate 桌面端的登录态（DPAPI 解密）优先于灵犀自己的 Cookies 库。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readComateSid, readSessionCookie } from '../lib/providers/lingxi.js'

test('Comate 登录态读不到时返回 null（不是错误，调用方继续找别的来源）', async () => {
  const sid = await readComateSid({ WPSCOMATE_AUTH_PATH: 'C:/definitely/not/here.json' })
  assert.equal(sid, null)
})

test('手动凭据优先于 Comate（用户显式配的账号可能是另一个 WPS 账号）', async () => {
  const r = await readSessionCookie(
    { WPSCOMATE_AUTH_PATH: 'C:/definitely/not/here.json' },
    { wps_sid: 'manual-sid' },
    { localOnly: true },
  )
  assert.equal(r.sid, 'manual-sid')
  assert.equal(r.host, 'manual')
})

test('Comate 也没有时，落到灵犀自己的 Cookies 库（读不到就报错，不静默成功）', async () => {
  await assert.rejects(
    () => readSessionCookie({ WPSCOMATE_AUTH_PATH: 'C:/definitely/not/here.json' }, null, { localOnly: true }),
    (error) => error.code === 'LINGXI_NO_COOKIE_DB',
  )
})
