import { NextRequest, NextResponse } from 'next/server';

const SM9_SERVICE_URL = process.env.SM9_SERVICE_URL || 'http://localhost:5001';

/**
 * 解密接口
 * POST /api/decrypt
 * 
 * 请求体: { 
 *   ciphertext?: string,
 *   ciphertexts?: string[],
 *   userId?: string
 * }
 * 响应: { success: boolean, plaintexts: string[], executionTime: string }
 */
export async function POST(request: NextRequest) {
  try {
    // 首先读取原始请求体
    const rawBody = await request.text();
    console.log('=== 解密请求开始 ===');
    console.log('原始请求体长度:', rawBody.length);
    console.log('原始请求体前100字符:', rawBody.substring(0, 100));
    
    // 尝试解析JSON
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (parseError) {
      console.error('JSON解析失败:', parseError);
      // 尝试修复JSON格式
      // 移除可能导致问题的字符
      const fixedBody = rawBody
        .replace(/[\u0000-\u001F\u007F]/g, '') // 移除控制字符
        .replace(/\r\n/g, '\\n') // 替换换行符
        .replace(/\n/g, '\\n');
      console.log('修复后的请求体前100字符:', fixedBody.substring(0, 100));
      body = JSON.parse(fixedBody);
    }
    
    const { ciphertext, ciphertexts, userId = 'user1', privateKey } = body;

    // 调试：打印接收到的请求体
    console.log('接收到的请求体:', JSON.stringify(body, null, 2));

    // 处理单个或多个密文
    let ciphertextList: string[] = [];
    
    if (ciphertext && typeof ciphertext === 'string') {
      const trimmedCiphertext = ciphertext.trim();
      console.log('原始密文内容长度:', trimmedCiphertext.length);
      console.log('密文内容前100字符:', trimmedCiphertext.substring(0, 100));
      
      // 检查是否包含JSON密文
      const jsonMatch = trimmedCiphertext.match(/\{[\s\S]*?\}/s);
      if (jsonMatch) {
        console.log('检测到JSON密文，提取并处理');
        console.log('提取到JSON密文:', jsonMatch[0].substring(0, 100) + '...');
        console.log('提取到的JSON密文完整内容:', jsonMatch[0]);
        // 只处理提取到的JSON密文
        ciphertextList = [jsonMatch[0]];
      } else {
        console.log('未检测到JSON密文，按多行处理');
        // 多行密文输入，每行一个密文
        const lines = trimmedCiphertext.split('\n');
        ciphertextList = lines.filter(line => line.trim().length > 0);
        console.log('处理后密文数量:', ciphertextList.length);
        console.log('处理后的密文列表:', ciphertextList);
      }
    } else if (ciphertexts && Array.isArray(ciphertexts)) {
      console.log('检测到密文数组，数量:', ciphertexts.length);
      ciphertextList = ciphertexts;
    }

    console.log('待解密的密文数量:', ciphertextList.length);

    if (ciphertextList.length === 0) {
      return NextResponse.json(
        { success: false, message: '请提供待解密的密文' },
        { status: 400 }
      );
    }

    // 调用后端 SM9 服务进行解密
    const plaintexts: string[] = [];
    let totalExecutionTime = 0;

    for (let i = 0; i < ciphertextList.length; i++) {
      try {
        console.log(`\n--- 处理第 ${i+1} 个密文 ---`);
        let ctData;
        
        try {
          // 尝试解析密文数据
          ctData = JSON.parse(ciphertextList[i]);
          console.log('解析后的密文数据:', ctData);
        } catch (parseError) {
          console.error('JSON解析失败，尝试提取JSON数据:', parseError);
          // 尝试从密文文本中提取JSON数据
          // 处理密文文件格式，提取JSON部分
          const jsonMatch = ciphertextList[i].match(/\{[^}]*\}/s);
          if (jsonMatch) {
            try {
              ctData = JSON.parse(jsonMatch[0]);
              console.log('从文本中提取并解析的密文数据:', ctData);
            } catch (extractError) {
              console.error('提取JSON数据失败:', extractError);
              throw new Error('无法解析密文数据');
            }
          } else {
            throw new Error('无法从密文中提取JSON数据');
          }
        }
        
        const C1 = ctData.C1;
        const C2 = ctData.C2;
        const s = ctData.s || 1;
        
        const requestData = { 
          userId, 
          C1,
          C2,
          C3: ctData.C3,
          C4: ctData.C4,
          C5: ctData.C5,
          s,
          privateKey
        };
        
        console.log('发送给后端的数据:', JSON.stringify(requestData, null, 2));
        
        const decryptResponse = await fetch(`${SM9_SERVICE_URL}/api/sm9/decrypt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData),
        });

        console.log('后端响应状态码:', decryptResponse.status);
        console.log('后端响应状态:', decryptResponse.statusText);

        if (!decryptResponse.ok) {
          console.error('HTTP请求失败，状态码:', decryptResponse.status);
          const errorText = await decryptResponse.text();
          console.error('HTTP请求失败，响应内容:', errorText);
          throw new Error(`HTTP ${decryptResponse.status}: ${decryptResponse.statusText} - ${errorText}`);
        }

        const result = await decryptResponse.json();
        
        // 调试输出：在控制台打印接收到的响应
        console.log('后端返回的完整响应:', JSON.stringify(result, null, 2));
        
        if (result.success) {
          // 解析解密结果，使用M字段作为解密消息
          let decryptedMessage = result.M;
          console.log('解密成功，M字段值:', decryptedMessage);
          plaintexts.push(decryptedMessage);
          
          const timeStr = result.executionTime;
          const timeMs = parseFloat(timeStr.replace('ms', ''));
          totalExecutionTime += timeMs;
        } else {
          console.log('后端返回失败:', result.message);
          plaintexts.push('解密失败');
        }
      } catch (error) {
        console.error('解密过程出错:', error);
        plaintexts.push('解密失败');
      }
    }

    return NextResponse.json({
      success: true,
      message: `成功解密${plaintexts.length}个密文`,
      data: {
        plaintexts,
      },
      executionTime: `${totalExecutionTime.toFixed(2)}ms`,
    });
  } catch (error) {
    console.error('Decryption error:', error);
    return NextResponse.json(
      { success: false, message: '解密失败，请稍后重试' },
      { status: 500 }
    );
  }
}
