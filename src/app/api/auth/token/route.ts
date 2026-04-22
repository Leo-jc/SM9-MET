import { NextRequest, NextResponse } from 'next/server';

/**
 * 测试授权接口
 * POST /api/auth/token
 * 
 * 请求体: { privateKey: string }
 * 响应: { success: boolean, token: string, message: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { privateKey } = body;

    if (!privateKey || typeof privateKey !== 'string') {
      return NextResponse.json(
        { success: false, message: '私钥不能为空' },
        { status: 400 }
      );
    }

    // 将token设置为私钥逗号后面的部分（第二部分）
    const commaIndex = privateKey.indexOf(',');
    const token = commaIndex >= 0 ? privateKey.slice(commaIndex + 1).trim() : privateKey;

    return NextResponse.json({
      success: true,
      message: 'Token生成成功',
      data: {
        token,
      },
    });
  } catch (error) {
    console.error('Token generation error:', error);
    return NextResponse.json(
      { success: false, message: 'Token生成失败，请稍后重试' },
      { status: 500 }
    );
  }
}
