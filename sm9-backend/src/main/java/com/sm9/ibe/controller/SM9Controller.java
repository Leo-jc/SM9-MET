package com.sm9.ibe.controller;

import com.sm9.ibe.service.SM9Service;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.ArrayList;

@RestController
@RequestMapping("/api/sm9")
@CrossOrigin(origins = "http://localhost:5000")
public class SM9Controller {

    private final SM9Service sm9Service;

    public SM9Controller(SM9Service sm9Service) {
        this.sm9Service = sm9Service;
    }

    @PostMapping("/setup")
    public ResponseEntity<Map<String, Object>> setup() {
        try {
            sm9Service.setUp();
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "SM9 system initialized successfully"
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "message", "Failed to initialize SM9 system: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/keygen")
    public ResponseEntity<Map<String, Object>> keygen(@RequestBody Map<String, Object> request) {
        try {
            String userId = (String) request.get("userId");
            int index = request.get("index") != null ? ((Number) request.get("index")).intValue() : 0;

            if (userId == null || userId.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "User ID is required"
                ));
            }

            Map<String, Object> keys = sm9Service.keyGen(userId, index);
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Key generation successful",
                "data", keys
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "message", "Key generation failed: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/encrypt")
    public ResponseEntity<Map<String, Object>> encrypt(@RequestBody Map<String, Object> request) {
        try {
            System.out.println("=== 前端调用加密接口 ===");
            System.out.println("请求参数: " + request);
            
            String userId = (String) request.get("userId");
            String messageStr = (String) request.get("message");
            int count = request.get("count") != null ? ((Number) request.get("count")).intValue() : 1;
            int s = request.get("s") != null ? ((Number) request.get("s")).intValue() : 1;

            if (userId == null || userId.isEmpty()) {
                System.out.println("错误: 用户ID为空");
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "User ID is required"
                ));
            }

            if (messageStr == null || messageStr.isEmpty()) {
                System.out.println("错误: 消息为空");
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "Message is required"
                ));
            }

            if (count < 1 || count > 100) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "密文数量必须在1-100之间"
                ));
            }

            if (s < 1 || s > 100) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "加密参数s必须在1-100之间"
                ));
            }

            // 将消息转换为 BigInteger（支持数字和字符串）
            BigInteger message = stringToBigInteger(messageStr);
            System.out.println("转换后的消息: " + message);
            System.out.println("密文数量: " + count);
            System.out.println("加密参数s: " + s);
            
            long startTime = System.currentTimeMillis();
            
            // 生成私钥（仅在首次加密时）
            Map<String, Object> keys = sm9Service.keyGen(userId, 0);
            
            // 生成多个密文
            List<Map<String, Object>> ciphertextList = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                Map<String, Object> ciphertext = sm9Service.encrypt(userId, i, message, s);
                // 将token附加到密文中
                ciphertext.put("token", keys.get("d2"));
                ciphertextList.add(ciphertext);
            }
            
            long endTime = System.currentTimeMillis();

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "成功生成" + count + "个密文");
            response.put("ciphertexts", ciphertextList);
            response.put("privateKey", keys.get("d1") + "," + keys.get("d2"));
            response.put("executionTime", (endTime - startTime) + "ms");

            System.out.println("=== 响应结果 ===");
            System.out.println("生成密文数量: " + ciphertextList.size());
            System.out.println("私钥: " + keys.get("d1") + "," + keys.get("d2"));
            System.out.println("================");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "message", "Encryption failed: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/decrypt")
    public ResponseEntity<Map<String, Object>> decrypt(@RequestBody Map<String, Object> request) {
        try {
            String userId = (String) request.get("userId");
            String C1 = (String) request.get("C1");
            String C2 = (String) request.get("C2");
            String C3 = (String) request.get("C3");
            String C4 = (String) request.get("C4");
            String C5 = (String) request.get("C5");
            int s = request.get("s") != null ? ((Number) request.get("s")).intValue() : 1;
            String privateKey = (String) request.get("privateKey");

            // userId 可选，如果未提供则使用默认值
            if (userId == null || userId.isEmpty()) {
                userId = "default";
            }

            if (C1 == null || C1.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "C1 is required"
                ));
            }

            if (C2 == null || C2.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "C2 is required"
                ));
            }

            long startTime = System.currentTimeMillis();
            Map<String, Object> result = sm9Service.decrypt(userId, C1, C2, C3, C4, C5, s, privateKey);
            long endTime = System.currentTimeMillis();

            // 将解密得到的M转换回字符串，保持与加密时的处理对称
            if (result.containsKey("M")) {
                try {
                    BigInteger mValue = new BigInteger(result.get("M").toString());
                    String mString = bigIntegerToString(mValue);
                    result.put("M", mString);
                } catch (Exception e) {
                    System.err.println("Failed to convert M to string: " + e.getMessage());
                }
            }
            System.out.println("executionTime："+(endTime - startTime) + "ms");
            result.put("executionTime", (endTime - startTime) + "ms");
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "message", "Decryption failed: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/test")
    public ResponseEntity<Map<String, Object>> testEquality(@RequestBody Map<String, Object> request) {
        try {
            List<Map<String, Object>> ciphertexts = (List<Map<String, Object>>) request.get("ciphertexts");
            
            if (ciphertexts == null || ciphertexts.size() < 2) {
                return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", "At least 2 ciphertexts required"
                ));
            }

            Map<String, Object>[] ciphertextArray = ciphertexts.toArray(new Map[0]);
            
            long startTime = System.currentTimeMillis();
            String result = sm9Service.test(ciphertextArray, null);
            long endTime = System.currentTimeMillis();

            if ("success".equals(result)) {
                return ResponseEntity.ok(Map.of(
                    "success", true,
                    "isEqual", true,
                    "message", "All ciphertexts encrypt the same message",
                    "executionTime", (endTime - startTime) + "ms"
                ));
            } else {
                return ResponseEntity.ok(Map.of(
                    "success", false,
                    "isEqual", false,
                    "message", result,
                    "executionTime", (endTime - startTime) + "ms"
                ));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of(
                "success", false,
                "message", "Test failed: " + e.getMessage()
            ));
        }
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "SM9 service is running",
            "service", "SM9 IBE Multi-ciphertext Equality Test",
            "version", "1.0.0"
        ));
    }

    /**
     * 将字符串转换为 BigInteger
     * - 纯数字字符串直接转换
     * - 其他字符串转换为 UTF-8 字节数组后转大整数，并添加标记前缀
     */
    private BigInteger stringToBigInteger(String str) {
        // 判断是否是纯数字
        if (str.matches("\\d+")) {
            return new BigInteger(str);
        }
        
        // 字符串：转换为 UTF-8 字节数组，然后转大整数
        byte[] bytes = str.getBytes(StandardCharsets.UTF_8);
        BigInteger num = BigInteger.ZERO;
        for (byte b : bytes) {
            num = num.multiply(BigInteger.valueOf(256)).add(BigInteger.valueOf(b & 0xFF));
        }
        return num;
    }
    
    /**
     * 将 BigInteger 转换为字符串
     * - 如果是纯数字，直接转换
     * - 否则，尝试将其转换回 UTF-8 字符串
     */
    private String bigIntegerToString(BigInteger num) {
        if (num.equals(BigInteger.ZERO)) {
            return "";
        }
        
        if (num.bitLength() <= 53) {
            return num.toString();
        }
        
        List<Byte> byteList = new ArrayList<>();
        BigInteger base = BigInteger.valueOf(256);

        while (num.compareTo(BigInteger.ZERO) > 0) {
            BigInteger[] divRem = num.divideAndRemainder(base);
            byteList.add((byte) divRem[1].intValue());
            num = divRem[0];
        }

        Collections.reverse(byteList);

        byte[] bytes = new byte[byteList.size()];
        for (int i = 0; i < byteList.size(); i++) {
            bytes[i] = byteList.get(i);
        }

        return new String(bytes, StandardCharsets.UTF_8);
    }
}