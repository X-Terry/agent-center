/**
 * 邮件发送测试脚本
 * 运行: node test-mail.mjs
 */
import nodemailer from 'nodemailer'
import { readFileSync } from 'fs'

// 手动解析 .env
const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split('\n')
    .filter(l => l.trim() && !l.startsWith('#'))
    .map(l => {
      const [k, ...v] = l.split('=')
      return [k.trim(), v.join('=').trim().replace(/^"|"$/g, '').replace(/^'|'$/g, '')]
    })
)

const { MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_USER, MAIL_PASS, MAIL_FROM } = env

console.log('📧 邮件配置：')
console.log('  HOST  :', MAIL_HOST)
console.log('  PORT  :', MAIL_PORT)
console.log('  SECURE:', MAIL_SECURE)
console.log('  USER  :', MAIL_USER)
console.log('  PASS  :', MAIL_PASS ? '✓ 已配置' : '✗ 未配置')
console.log('  FROM  :', MAIL_FROM)
console.log('')

// ⚠️  检测 MAIL_USER 是否是邮箱格式
if (!MAIL_USER?.includes('@')) {
  console.warn('⚠️  [警告] MAIL_USER 不是邮箱地址格式，SMTP 登录可能失败。')
  console.warn('   请检查 .env 中 MAIL_USER 是否应为 SMTP 登录邮箱（如 ai@oigcn.com）')
  console.warn('')
}

const transporter = nodemailer.createTransport({
  host: MAIL_HOST,
  port: parseInt(MAIL_PORT || '465'),
  secure: MAIL_SECURE !== 'false',
  auth: { user: MAIL_USER, pass: MAIL_PASS },
})

// 收件地址：发给自己做测试
const TO = MAIL_USER?.includes('@') ? MAIL_USER : MAIL_FROM

console.log(`📤 正在发送测试邮件到：${TO} ...`)

try {
  const info = await transporter.sendMail({
    from: MAIL_FROM || MAIL_USER,
    to: TO,
    subject: 'Agent Center 邮件测试',
    html: `
      <div style="font-family:Arial,sans-serif;padding:24px;background:#f5f0f8;border-radius:12px;">
        <h2 style="color:#9e8ab8;">✅ 邮件发送成功</h2>
        <p>这是 Agent Center 的 SMTP 连通性测试邮件。</p>
        <p style="color:#666;font-size:12px;">发送时间：${new Date().toLocaleString('zh-CN')}</p>
      </div>
    `,
  })
  console.log('✅ 发送成功！Message ID:', info.messageId)
} catch (err) {
  console.error('❌ 发送失败：', err.message)
  if (err.code === 'EAUTH') {
    console.error('   → 认证失败，请检查 MAIL_USER 和 MAIL_PASS（授权码）是否正确')
  } else if (err.code === 'ECONNREFUSED') {
    console.error('   → 连接被拒，请检查 MAIL_HOST 和 MAIL_PORT')
  } else if (err.code === 'ETIMEDOUT') {
    console.error('   → 连接超时，可能是防火墙或端口被封锁')
  }
}
