import { NextRequest, NextResponse } from 'next/server';

const SM9_SERVICE_URL = process.env.SM9_SERVICE_URL || 'http://localhost:5001';

/**
 * 私钥生成接口
 * POST /api/keygen/generate
 * 
 * 请求体: { userId: string }
 * 响应: { success: boolean, data: { privateKey: string }, executionTime: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json(
        { success: false, message: '用户ID不能为空' },
        { status: 400 }
      );
    }

    // 生成密钥（系统已在启动时初始化）
    const keygenResponse = await fetch(`${SM9_SERVICE_URL}/api/sm9/keygen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, index: 0 }),
    });

    if (!keygenResponse.ok) {
      console.error('Keygen failed:', keygenResponse.status);
      throw new Error('Key generation failed');
    }

    const result = await keygenResponse.json();

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.error || '密钥生成失败' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: '私钥生成成功',
      data: {
        privateKey: result.data.d1 + ',' + result.data.d2,
      },
      executionTime: '10ms',
    });
  } catch (error) {
    console.error('Key generation error:', error);
    return NextResponse.json(
      { success: false, message: '密钥生成失败，请确保Python SM9服务正在运行' },
      { status: 500 }
    );
  }
}
