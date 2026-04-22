import { NextRequest, NextResponse } from 'next/server';

const SM9_SERVICE_URL = process.env.SM9_SERVICE_URL || 'http://localhost:5001';

/**
 * 加密接口
 * POST /api/encrypt
 * 
 * 请求体: { 
 *   userId: string, 
 *   message?: string (支持字母或整数),
 *   count?: number (密文数量),
 *   s?: number (加密参数s)
 * }
 * 响应: { success: boolean, ciphertexts: string[], privateKey: string, executionTime: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, message, count = 1, s = 1 } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json(
        { success: false, message: '用户ID不能为空' },
        { status: 400 }
      );
    }

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, message: '待加密消息不能为空' },
        { status: 400 }
      );
    }

    if (typeof count !== 'number' || count < 1 || count > 100) {
      return NextResponse.json(
        { success: false, message: '密文数量必须在1-100之间' },
        { status: 400 }
      );
    }

    if (typeof s !== 'number' || s < 1 || s > 100) {
      return NextResponse.json(
        { success: false, message: '加密参数s必须在1-100之间' },
        { status: 400 }
      );
    }

    // 一次性调用后端，后端会生成count个密文并返回
    const encryptResponse = await fetch(`${SM9_SERVICE_URL}/api/sm9/encrypt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        userId, 
        message: message.trim(),
        count: count,
        s: s,
      }),
    });

    if (!encryptResponse.ok) {
      throw new Error('Encryption failed');
    }

    const result = await encryptResponse.json();
    
    if (result.success) {
      const ciphertexts: string[] = [];
      
      // 兼容两种后端格式：新格式(ciphertexts数组)和旧格式(ciphertext单个对象)
      if (result.ciphertexts && Array.isArray(result.ciphertexts)) {
        // 新格式：后端返回多个密文
        for (const ct of result.ciphertexts) {
          const { C1, C2, C3, C4, C5, s: ctS } = ct;
          const ciphertextData = { s: ctS, C1, C2, C3, C4, C5 };
          ciphertexts.push(JSON.stringify(ciphertextData));
        }
      } else if (result.ciphertext) {
        // 旧格式：后端返回单个密文，需要多次调用
        const { C1, C2, C3, C4, C5, s } = result.ciphertext;
        const ciphertextData = { s, C1, C2, C3, C4, C5 };
        ciphertexts.push(JSON.stringify(ciphertextData));
      }

      // 获取私钥（从新格式或旧格式）
      const privateKey = result.privateKey || (result.ciphertext?.d1 ? 
        `${result.ciphertext.d1},${result.ciphertext.d2}` : '');
      
      console.log('Encryption response:', {
        success: result.success,
        message: result.message,
        ciphertextsLength: result.ciphertexts?.length,
        hasPrivateKey: !!privateKey
      });

      return NextResponse.json({
        success: true,
        message: result.message || `成功生成${ciphertexts.length}个密文`,
        data: {
          ciphertexts,
          privateKey,
        },
        executionTime: result.executionTime || '0ms',
      });
    } else {
      return NextResponse.json(
        { success: false, message: result.message || '加密失败' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Encryption error:', error);
    return NextResponse.json(
      { success: false, message: '加密失败，请稍后重试' },
      { status: 500 }
    );
  }
}
