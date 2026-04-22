import { NextRequest, NextResponse } from 'next/server';

const SM9_SERVICE_URL = process.env.SM9_SERVICE_URL || 'http://localhost:5001';

/**
 * 多密文等值测试接口
 * POST /api/test/equality
 * 
 * 请求体: { 
 *   ciphertexts: string[],
 *   userId?: string
 * }
 * 响应: { success: boolean, isEqual: boolean, message: string, executionTime: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ciphertexts, userId = 'user1' } = body;

    if (!ciphertexts || !Array.isArray(ciphertexts) || ciphertexts.length < 2) {
      return NextResponse.json(
        { success: false, message: '至少需要提供2个密文进行等值测试' },
        { status: 400 }
      );
    }

    // 解析密文数据，提取必要字段和token
    const ciphertextDataList = ciphertexts.map((ctStr: string) => {
      const ctData = JSON.parse(ctStr);
      const ciphertextObj = {
        C1: ctData.C1,
        C2: ctData.C2,
        C3: ctData.C3,
        C4: ctData.C4,
        C5: ctData.C5,
        s: ctData.s, // 提取s字段
        userId: userId,
      };
      
      // 从密文中提取token（如果存在）
      if (ctData.token) {
        ciphertextObj.token = ctData.token;
      } else if (ctData.d2) {
        ciphertextObj.token = ctData.d2;
      }
      
      return ciphertextObj;
    });

    // 调用后端服务进行等值测试，token从密文中提取
    const testResponse = await fetch(`${SM9_SERVICE_URL}/api/sm9/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        ciphertexts: ciphertextDataList
      }),
    });

    if (!testResponse.ok) {
      throw new Error('Equality test failed');
    }

    const result = await testResponse.json();

    return NextResponse.json({
      success: result.success,
      message: result.message || (result.isEqual 
        ? '密文等值测试通过：所有密文对应的明文相同' 
        : '密文等值测试结果：密文对应的明文不完全相同'),
      data: {
        isEqual: result.isEqual,
        ciphertextCount: ciphertexts.length,
      },
      executionTime: result.executionTime || '0ms',
    });
  } catch (error) {
    console.error('Equality test error:', error);
    return NextResponse.json(
      { success: false, message: '等值测试失败，请稍后重试' },
      { status: 500 }
    );
  }
}
