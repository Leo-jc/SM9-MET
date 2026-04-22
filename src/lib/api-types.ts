/**
 * 多密文等值测试系统 - API 接口文档
 * 
 * 本系统提供以下核心API接口：
 * 
 * 1. 私钥生成接口
 *    POST /api/key/generate
 *    请求体: { userId: string }
 *    响应: { success: boolean, publicKey: string, privateKey: string, message: string }
 * 
 * 2. 加密接口
 *    POST /api/encrypt
 *    请求体: { 
 *      userId: string, 
 *      message: string (可选),
 *      ciphertexts: string[] (可选), 
 *      count: number (s值) 
 *    }
 *    响应: { success: boolean, ciphertexts: string[], message: string }
 * 
 * 3. 解密接口
 *    POST /api/decrypt
 *    请求体: { 
 *      ciphertext: string (可选), 
 *      ciphertexts: string[] (可选), 
 *      privateKey: string (可选),
 *      fileName: string (可选)
 *    }
 *    响应: { success: boolean, plaintexts: string[], message: string }
 * 
 * 4. 测试授权接口
 *    POST /api/auth/token
 *    请求体: { privateKey: string }
 *    响应: { success: boolean, token: string, message: string }
 * 
 * 5. 多密文等值测试接口
 *    POST /api/test/equality
 *    请求体: { 
 *      token: string,
 *      ciphertexts: string[]
 *    }
 *    响应: { success: boolean, isEqual: boolean, message: string }
 */

export const API_ENDPOINTS = {
  KEY_GENERATE: '/api/keygen/generate',
  ENCRYPT: '/api/encrypt',
  DECRYPT: '/api/decrypt',

  TEST_EQUALITY: '/api/test/equality',
} as const;

export type ApiResponse<T = unknown> = {
  success: boolean;
  message: string;
  data?: T;
};

export type KeyGenerateRequest = {
  userId: string;
};

export type KeyGenerateResponse = ApiResponse<{
  publicKey: string;
  privateKey: string;
}>;

export type EncryptRequest = {
  userId: string;
  message?: string;
  ciphertexts?: string[];
  count?: number;
};

export type EncryptResponse = ApiResponse<{
  ciphertexts: string[];
}>;

export type DecryptRequest = {
  ciphertext?: string;
  ciphertexts?: string[];
  privateKey?: string;
};

export type DecryptResponse = ApiResponse<{
  plaintexts: string[];
}>;

export type AuthTokenRequest = {
  privateKey: string;
};

export type AuthTokenResponse = ApiResponse<{
  token: string;
}>;

export type TestEqualityRequest = {
  token: string;
  ciphertexts: string[];
};

export type TestEqualityResponse = ApiResponse<{
  isEqual: boolean;
}>;
