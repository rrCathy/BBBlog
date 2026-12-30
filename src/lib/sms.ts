/** 短信服务商抽象：接入真实服务商时实现该接口并替换 smsProvider */
export interface SmsProvider {
  send(phone: string, code: string): Promise<void>;
}

/** 演示用 Mock：验证码仅打印到服务端日志 */
class MockSmsProvider implements SmsProvider {
  async send(phone: string, code: string): Promise<void> {
    console.log(`[MOCK SMS] 向 ${phone} 发送验证码：${code}（5 分钟内有效，请勿泄露）`);
  }
}

export const smsProvider: SmsProvider = new MockSmsProvider();

/** Mock 模式下验证码直接随接口响应返回（课程演示用） */
export function isSmsMock(): boolean {
  return process.env.MOCK_SMS !== "false";
}

export function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
