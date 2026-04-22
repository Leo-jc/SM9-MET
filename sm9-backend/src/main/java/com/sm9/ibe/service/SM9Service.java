package com.sm9.ibe.service;

import it.unisa.dia.gas.jpbc.Element;
import it.unisa.dia.gas.jpbc.Field;
import it.unisa.dia.gas.jpbc.Pairing;
import it.unisa.dia.gas.plaf.jpbc.pairing.PairingFactory;
import org.springframework.stereotype.Service;

import jakarta.annotation.PostConstruct;
import java.io.*;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.Base64;

@Service
public class SM9Service {

    private static final String SYSTEM_PARAMS_FILE = "sm9_system_params.dat";
    
    private Element P1;
    private Element P2;
    private int lamda;
    private BigInteger p;
    private Element g1;
    private Element g2;
    private Element alpha;
    private Element beta;
    private Element P_pub;
    private Pairing pairing;

    // 存储用户密钥
    private final Map<String, Element[]> userKeys = new HashMap<>();
    
    // 存储密文
    private final Map<Integer, CiphertextData> ciphertexts = new HashMap<>();
    
    private static class CiphertextData {
        Element C1;
        byte[] C2;
        Element C3;
        byte[] C4;
        byte[] C5;
        String userId;
    }

    @PostConstruct
    public void init() {
        setUp();
    }

    public void setUp() {
        try {
            // 1. 尝试加载已保存的系统参数
            if (loadSystemParams()) {
                System.out.println("SM9 system loaded from saved parameters");
                System.out.println("G1 group order: " + p);
                System.out.println("阶数长度(比特): " + p.bitLength());
                System.out.println("安全等级：" + lamda);
                System.out.println("私钥(alpha,beta):" + alpha + "," + beta);
                return;
            }
            
            // 2. 安全初始化配对参数
            pairing = PairingFactory.getPairing("f.properties");

            // 3. 安全获取G1群对象
            Field G1 = pairing.getG1();
            Field G2 = pairing.getG2();

            // 4. 获取阶数并转换为BigInteger
            P1 = G1.newRandomElement();
            P2 = G2.newRandomElement();
            p = G1.getOrder();
            lamda = 80;
            alpha = pairing.getZr().newRandomElement();
            beta = pairing.getZr().newRandomElement();
            P_pub = P1.duplicate().mulZn(alpha);
            g1 = pairing.pairing(P1.duplicate().mulZn(alpha), P2);
            g2 = pairing.pairing(P1.duplicate().mulZn(beta), P2);
            
            // 5. 验证阶数有效性
            if (p.compareTo(BigInteger.valueOf(1)) < 0) {
                throw new ArithmeticException("无效的群阶数: " + p);
            }
            
            // 6. 保存系统参数
            saveSystemParams();
            
            System.out.println("SM9 system initialized successfully");
            System.out.println("G1 group order: " + p);
            System.out.println("阶数长度(比特): " + p.bitLength());
            System.out.println("安全等级：" + lamda);
            System.out.println("私钥(alpha,beta):" + alpha + "," + beta);
        } catch (Exception e) {
            System.err.println("Error initializing SM9 system: " + e.getMessage());
            e.printStackTrace();
        }
    }
    
    private void saveSystemParams() throws Exception {
        try (ObjectOutputStream oos = new ObjectOutputStream(new FileOutputStream(SYSTEM_PARAMS_FILE))) {
            oos.writeObject(Base64.getEncoder().encodeToString(P1.toBytes()));
            oos.writeObject(Base64.getEncoder().encodeToString(P2.toBytes()));
            oos.writeInt(lamda);
            oos.writeObject(p);
            oos.writeObject(Base64.getEncoder().encodeToString(alpha.toBytes()));
            oos.writeObject(Base64.getEncoder().encodeToString(beta.toBytes()));
            oos.writeObject(Base64.getEncoder().encodeToString(P_pub.toBytes()));
            oos.writeObject(Base64.getEncoder().encodeToString(g1.toBytes()));
            oos.writeObject(Base64.getEncoder().encodeToString(g2.toBytes()));
            System.out.println("System parameters saved to " + SYSTEM_PARAMS_FILE);
        }
    }
    
    private boolean loadSystemParams() throws Exception {
        File paramsFile = new File(SYSTEM_PARAMS_FILE);
        if (!paramsFile.exists()) {
            System.out.println("System parameters file not found, initializing new system");
            return false;
        }
        
        try (ObjectInputStream ois = new ObjectInputStream(new FileInputStream(paramsFile))) {
            // 1. 初始化配对参数
            pairing = PairingFactory.getPairing("f.properties");
            
            // 2. 加载参数
            String p1Str = (String) ois.readObject();
            String p2Str = (String) ois.readObject();
            lamda = ois.readInt();
            p = (BigInteger) ois.readObject();
            String alphaStr = (String) ois.readObject();
            String betaStr = (String) ois.readObject();
            String pPubStr = (String) ois.readObject();
            String g1Str = (String) ois.readObject();
            String g2Str = (String) ois.readObject();
            
            // 3. 恢复Element对象
            Field G1 = pairing.getG1();
            Field G2 = pairing.getG2();
            Field GT = pairing.getGT();
            Field Zr = pairing.getZr();
            
            P1 = G1.newElementFromBytes(Base64.getDecoder().decode(p1Str));
            P2 = G2.newElementFromBytes(Base64.getDecoder().decode(p2Str));
            alpha = Zr.newElementFromBytes(Base64.getDecoder().decode(alphaStr));
            beta = Zr.newElementFromBytes(Base64.getDecoder().decode(betaStr));
            P_pub = G1.newElementFromBytes(Base64.getDecoder().decode(pPubStr));
            g1 = GT.newElementFromBytes(Base64.getDecoder().decode(g1Str));
            g2 = GT.newElementFromBytes(Base64.getDecoder().decode(g2Str));
            
            System.out.println("System parameters loaded successfully");
            return true;
        } catch (Exception e) {
            System.err.println("Error loading system parameters: " + e.getMessage());
            return false;
        }
    }

    public Map<String, Object> keyGen(String userId, int index) throws Exception {
        Element HID = pairing.getZr().newElement().set(H0(userId));
        Element d1 = P2.duplicate().mulZn(alpha.duplicate().div(alpha.duplicate().add(HID)));
        Element d2 = P2.duplicate().mulZn(beta.duplicate().div(alpha.duplicate().add(HID)));
        
        // 存储用户密钥
        userKeys.put(userId, new Element[]{d1, d2});

        return Map.of(
            "d1", Base64.getEncoder().encodeToString(d1.toBytes()),
            "d2", Base64.getEncoder().encodeToString(d2.toBytes())
        );
    }

    public Map<String, Object> encrypt(String userId, int index, BigInteger M, int s) throws Exception {
        try {
            System.out.println("=== 前端调用加密接口 ===");
            System.out.println("用户ID: " + userId);
            System.out.println("索引: " + index);
            System.out.println("明文: " + M);
            System.out.println("密文数量: " + s);
            
            System.out.println("1. 生成fArray");
            BigInteger[] fArray = getFArray(s, M);
            System.out.println("fArray生成成功: " + Arrays.toString(fArray));
            
            System.out.println("2. 生成随机元素");
            Element A = pairing.getZr().newRandomElement();
            Element r1 = pairing.getZr().newRandomElement();
            Element r2 = pairing.getZr().newRandomElement();
            System.out.println("随机元素生成成功");
            
            System.out.println("3. 计算HID");
            Element HID = pairing.getZr().newElement().set(H0(userId));
            System.out.println("HID计算成功: " + HID);
            
            System.out.println("4. 计算pp");
            Element pp = P_pub.duplicate().add(P1.duplicate().mulZn(HID));
            System.out.println("pp计算成功");
            
            System.out.println("5. 计算C1");
            Element C1 = pp.duplicate().mulZn(r1);
            System.out.println("C1计算成功");
            
            System.out.println("6. 计算C2");
            byte[] C2 = xor(H1(g1.duplicate().powZn(r1).toString()), concatArrays(convertTo160Bit(M), convertTo160Bit(r1.toBigInteger())));
            System.out.println("C2计算成功");

            System.out.println("7. 计算C3");
            Element C3 = pp.duplicate().mulZn(r2);
            System.out.println("C3计算成功");
            
            System.out.println("8. 计算C4");
            String string = g2.duplicate().powZn(r2).toString();
            System.out.println("g2.powZn计算成功");
            
            System.out.println("9. 计算f(fArray, A, s)");
            BigInteger fResult = f(fArray, A.toBigInteger(), s);
            System.out.println("f计算成功: " + fResult);
            
            System.out.println("10. 计算C4");
            byte[] C4 = xor(H1(string), concatArrays(convertTo160Bit(A.toBigInteger()), convertTo160Bit(fResult)));
            System.out.println("C4计算成功");
            
            System.out.println("11. 计算C5");
            StringBuilder stringBuilder = new StringBuilder();
            stringBuilder.append(s).append(C1).append(Arrays.toString(C2)).append(C3).append(Arrays.toString(C4)).append(string);
            for (int i = 0; i < s; i++) {
                stringBuilder.append(fArray[i].toString());
            }
            byte[] C5 = H2(stringBuilder.toString());
            System.out.println("C5计算成功");
            
            // 存储密文
            System.out.println("12. 存储密文");
            CiphertextData ct = new CiphertextData();
            ct.C1 = C1;
            ct.C2 = C2;
            ct.C3 = C3;
            ct.C4 = C4;
            ct.C5 = C5;
            ct.userId = userId;
            ciphertexts.put(index, ct);
            System.out.println("密文存储成功");
            
            // 构建返回结果
            System.out.println("13. 构建返回结果");
            Map<String, Object> result = new HashMap<>();
            result.put("C1", Base64.getEncoder().encodeToString(C1.toBytes()));
            result.put("C2", Base64.getEncoder().encodeToString(C2));
            result.put("C3", Base64.getEncoder().encodeToString(C3.toBytes()));
            result.put("C4", Base64.getEncoder().encodeToString(C4));
            result.put("C5", Base64.getEncoder().encodeToString(C5));
            result.put("s", s);
            System.out.println("返回结果构建成功");
            
            // 输出加密结果
            System.out.println("=== 加密结果 ===");
            System.out.println("C1: " + result.get("C1"));
            System.out.println("C2: " + result.get("C2"));
            System.out.println("C3: " + result.get("C3"));
            System.out.println("C4: " + result.get("C4"));
            System.out.println("C5: " + result.get("C5"));
            System.out.println("s: " + result.get("s"));
            System.out.println("================");
            
            return result;
        } catch (Exception e) {
            System.err.println("加密过程中发生错误: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    public Map<String, Object> decrypt(String userId, String c1Str, String c2Base64, String c3Str, String c4Base64, String c5Base64, int s, String privateKey) throws Exception {
        try {
            System.out.println("=== 前端调用解密接口 ===");
            System.out.println("用户ID: " + userId);
            System.out.println("C1: " + c1Str);
            System.out.println("C2: " + c2Base64);
            System.out.println("C3: " + c3Str);
            System.out.println("C4: " + c4Base64);
            System.out.println("C5: " + c5Base64);
            System.out.println("s: " + s);
            System.out.println("privateKey: " + privateKey);
            
            // 从Base64字符串解码并创建Element对象
            System.out.println("1. 解码密文");
            byte[] c1Bytes = Base64.getDecoder().decode(c1Str);
            Element C1 = pairing.getG1().newElementFromBytes(c1Bytes);
            byte[] C2 = Base64.getDecoder().decode(c2Base64);
            byte[] c3Bytes = Base64.getDecoder().decode(c3Str);
            Element C3 = pairing.getG1().newElementFromBytes(c3Bytes);
            byte[] C4 = Base64.getDecoder().decode(c4Base64);
            byte[] C5 = Base64.getDecoder().decode(c5Base64);
            System.out.println("密文解码成功");
            
            // 解析私钥
            System.out.println("2. 解析私钥");
            Element d1, d2;
            if (privateKey != null && !privateKey.isEmpty()) {
                // 从传入的私钥解析（Base64编码的bytes形式）
                try {
                    String[] keyParts = privateKey.split(",");
                    if (keyParts.length >= 2) {
                        // 格式: d1Base64,d2Base64
                        byte[] d1Bytes = Base64.getDecoder().decode(keyParts[0].trim());
                        byte[] d2Bytes = Base64.getDecoder().decode(keyParts[1].trim());
                        
                        // 私钥d1和d2应该是G2群的元素
                        d1 = pairing.getG2().newElementFromBytes(d1Bytes);
                        d2 = pairing.getG2().newElementFromBytes(d2Bytes);
                    } else {
                        throw new IllegalArgumentException("Invalid private key format: expected d1Base64,d2Base64");
                    }
                } catch (Exception e) {
                    throw new IllegalArgumentException("Failed to parse private key: " + e.getMessage(), e);
                }
            } else {
                // 从内存中获取用户密钥
                Element[] keys = userKeys.get(userId);
                if (keys == null) {
                    throw new IllegalArgumentException("User key not found: " + userId);
                }
                d1 = keys[0];
                d2 = keys[1];
            }
            System.out.println("私钥解析成功");
            
            System.out.println("3. 解密消息");
            byte[] temp = xor(C2, H1(pairing.pairing(C1, d1).toString()));
            BigInteger[] result = extract(temp);
            BigInteger M_ = result[0];
            BigInteger r1_ = result[1];
            System.out.println("消息解密成功: " + M_);
            
            System.out.println("4. 解密A和fA");
            String string = pairing.pairing(C3, d2).toString();
            temp = xor(C4, H1(string));
            result = extract(temp);
            BigInteger A_ = result[0];
            BigInteger fA_ = result[1];
            System.out.println("A和fA解密成功: A=" + A_ + ", fA=" + fA_);
            
            System.out.println("5. 生成fArray");
            BigInteger[] fArray_ = getFArray(s, M_);
            System.out.println("fArray生成成功: " + Arrays.toString(fArray_));
            
            System.out.println("6. 计算C5_");
            StringBuilder stringBuilder = new StringBuilder();
            stringBuilder.append(s).append(C1).append(Arrays.toString(C2)).append(C3).append(Arrays.toString(C4)).append(string);
            for (int j = 0; j < s; j++) {
                stringBuilder.append(fArray_[j].toString());
            }
            byte[] C5_ = H2(stringBuilder.toString());
            System.out.println("C5_计算成功");
            
            System.out.println("7. 验证密文");
            boolean fValid = f(fArray_, A_, s).equals(fA_);
            boolean c5Valid = Arrays.equals(C5, C5_);
            boolean isValid = fValid && c5Valid;
            
            System.out.println("f验证: " + fValid);
            System.out.println("C5验证: " + c5Valid);
            System.out.println("整体验证: " + isValid);
            
            if (!isValid) {
                System.out.println("密文错误");
            } else {
                System.out.println("解密结果M_: " + M_);
            }
            
            // 构建返回结果
            System.out.println("8. 构建返回结果");
            Map<String, Object> resultMap=new HashMap<>();
            resultMap.put("success", true);
            resultMap.put("M", M_);
            System.out.println("返回结果构建成功");
            
            // 输出解密结果
            System.out.println("=== 解密结果 ===");
            System.out.println("成功: " + isValid);
            System.out.println("消息: " + M_);
            System.out.println("A: " + A_);
            System.out.println("fA: " + fA_);
            System.out.println("===============");
            
            return resultMap;
        } catch (Exception e) {
            System.err.println("解密过程中发生错误: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    /**
     * 从token解析d2（token是私钥逗号后面的部分，即d2的Base64编码）
     */
    private Element parseD2FromToken(String token) {
        if (token == null || token.isEmpty()) {
            throw new IllegalArgumentException("Token不能为空");
        }
        
        try {
            // token可能是"d1,d2"格式，需要提取d2部分
            String d2Str = token.trim();
            if (d2Str.contains(",")) {
                // 提取逗号后面的部分作为d2
                d2Str = d2Str.substring(d2Str.indexOf(",") + 1).trim();
            }
            
            // d2是Base64编码
            byte[] d2Bytes = Base64.getDecoder().decode(d2Str);
            Element d2 = pairing.getG2().newElementFromBytes(d2Bytes);
            return d2;
        } catch (Exception e) {
            throw new IllegalArgumentException("解析token中的d2失败: " + e.getMessage() + "，请检查token是否为有效的Base64编码", e);
        }
    }

    public String test(Map<String, Object>[] ciphertexts, String token) throws Exception {
        int s = ciphertexts.length;
        if (s < 2) {
            throw new IllegalArgumentException("请提供至少2个密文进行等值测试");
        }

        // 检查所有密文是否包含必要字段
        for (int i = 0; i < s; i++) {
            Map<String, Object> ct = ciphertexts[i];
            if (!ct.containsKey("C1") || !ct.containsKey("C2") || !ct.containsKey("C3") || 
                !ct.containsKey("C4") || !ct.containsKey("C5") || !ct.containsKey("s")) {
                throw new IllegalArgumentException("第" + (i + 1) + "个密文缺少必要字段，请确保所有密文都包含C1、C2、C3、C4、C5和s字段");
            }
        }

        // 检查所有密文的s值是否一致且等于密文数量
        Integer firstS = null;
        for (int i = 0; i < s; i++) {
            Map<String, Object> ct = ciphertexts[i];
            Integer currentS = null;
            
            if (ct.get("s") instanceof Number) {
                currentS = ((Number) ct.get("s")).intValue();
            } else if (ct.get("s") instanceof String) {
                try {
                    currentS = Integer.parseInt((String) ct.get("s"));
                } catch (NumberFormatException e) {
                    throw new IllegalArgumentException("第" + (i + 1) + "个密文的s值格式错误，必须是数字");
                }
            } else {
                throw new IllegalArgumentException("第" + (i + 1) + "个密文的s值类型错误");
            }
            
            if (firstS == null) {
                firstS = currentS;
            } else if (!firstS.equals(currentS)) {
                throw new IllegalArgumentException("所有等值测试的密文中s存在不相等的情况或者s值和密文数量不相等");
            }
            
            if (currentS != s) {
                throw new IllegalArgumentException("所有等值测试的密文中s存在不相等的情况或者s值和密文数量不相等");
            }
        }

        BigInteger[] A = new BigInteger[s];
        BigInteger[] fA = new BigInteger[s];
        String[] pairingStr = new String[s];

        for (int i = 0; i < s; i++) {
            Map<String, Object> ct = ciphertexts[i];
            
            // 从当前密文中提取token（d2）
            String currentToken = token;
            if (currentToken == null || currentToken.isEmpty()) {
                if (ct.containsKey("token")) {
                    currentToken = (String) ct.get("token");
                } else if (ct.containsKey("d2")) {
                    currentToken = (String) ct.get("d2");
                } else {
                    throw new IllegalArgumentException("第" + (i + 1) + "个密文中未找到token，请确保每个密文都包含token字段");
                }
            }
            
            try {
                Element d2 = parseD2FromToken(currentToken);
                
                String c3Str = (String) ct.get("C3");
                String c4Base64 = (String) ct.get("C4");

                // 从Base64字符串解码并创建Element对象
                byte[] c3Bytes = Base64.getDecoder().decode(c3Str);
                Element C3 = pairing.getG1().newElementFromBytes(c3Bytes);

                pairingStr[i] = pairing.pairing(C3, d2).toString();
                byte[] C4 = Base64.getDecoder().decode(c4Base64);
                byte[] temp = xor(C4, H1(pairingStr[i]));
                BigInteger[] reusable = extract(temp);
                A[i] = reusable[0];
                fA[i] = reusable[1];
            } catch (Exception e) {
                throw new IllegalArgumentException("处理第" + (i + 1) + "个密文时失败: " + e.getMessage() + "，请检查密文格式和token是否正确", e);
            }
        }

        try {
            BigInteger[] solution = interpolate(A, fA, p);
            solution[0] = solution[0].subtract(BigInteger.ONE);

            StringBuilder stringBuilder = new StringBuilder();
            for (int i = 0; i < s; i++) {
                stringBuilder.append(solution[i].toString());
            }
            String string = stringBuilder.toString();

            for (int i = 0; i < s; i++) {
                Map<String, Object> ct = ciphertexts[i];
                String c1Str = (String) ct.get("C1");
                String c2Base64 = (String) ct.get("C2");
                String c3Str = (String) ct.get("C3");
                String c4Base64 = (String) ct.get("C4");
                String c5Base64 = (String) ct.get("C5");

                // 从Base64字符串解码并创建Element对象
                byte[] c1Bytes = Base64.getDecoder().decode(c1Str);
                Element C1 = pairing.getG1().newElementFromBytes(c1Bytes);
                byte[] C2 = Base64.getDecoder().decode(c2Base64);
                byte[] c3Bytes = Base64.getDecoder().decode(c3Str);
                Element C3 = pairing.getG1().newElementFromBytes(c3Bytes);
                byte[] C4 = Base64.getDecoder().decode(c4Base64);
                byte[] C5 = Base64.getDecoder().decode(c5Base64);

                stringBuilder = new StringBuilder();
                stringBuilder.append(s).append(C1).append(Arrays.toString(C2))
                            .append(C3).append(Arrays.toString(C4)).append(pairingStr[i]).append(string);
                byte[] C5_ = H2(stringBuilder.toString());
                if (!Arrays.equals(C5, C5_)) {
                    return "密文中不是所有都加密了相同的明文";
                }
            }
            return "success";
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException("密文中不是所有都加密了相同的明文");
        } catch (Exception e) {
            throw new IllegalArgumentException("密文中不是所有都加密了相同的明文");
        }
    }

    private BigInteger[] interpolate(BigInteger[] A, BigInteger[] y, BigInteger p) {
        int t = A.length;
        // 1. 计算差商获取Newton系数
        BigInteger[] D = Arrays.copyOf(y, t);
        BigInteger[] b = new BigInteger[t];
        b[0] = D[0];

        for (int k = 1; k < t; k++) {
            for (int i = t - 1; i >= k; i--) {
                BigInteger numerator = D[i].subtract(D[i - 1]).mod(p);
                BigInteger denominator = A[i].subtract(A[i - k]).mod(p);

                if (denominator.equals(BigInteger.ZERO)) {
                    throw new ArithmeticException("重复点导致分母为零: A[" + i + "] = A[" + (i - k) + "]");
                }

                BigInteger invDenom = denominator.modInverse(p);
                D[i] = numerator.multiply(invDenom).mod(p);
            }
            b[k] = D[k];
        }

        // 2. 转换为标准幂基系数
        BigInteger[] coeffs = new BigInteger[t];
        Arrays.fill(coeffs, BigInteger.ZERO);
        coeffs[0] = b[0];  // 常数项

        // 初始化基底多项式: q₀(x) = 1
        BigInteger[] q = new BigInteger[t];
        Arrays.fill(q, BigInteger.ZERO);
        q[0] = BigInteger.ONE;

        for (int k = 1; k < t; k++) {
            // 更新基底多项式: qₖ(x) = (x - A_{k-1})·qₖ₋₁(x)
            BigInteger[] newQ = new BigInteger[t];
            Arrays.fill(newQ, BigInteger.ZERO);

            // 乘以x (系数右移)
            for (int i = 0; i < t - 1; i++) {
                newQ[i + 1] = q[i];
            }

            // 减去A_{k-1}·q(x)
            for (int i = 0; i < t; i++) {
                BigInteger term = (q[i] != null) ? q[i].multiply(A[k - 1]) : BigInteger.ZERO;
                if (newQ[i] == null) newQ[i] = BigInteger.ZERO;
                newQ[i] = newQ[i].subtract(term).mod(p);
            }

            q = newQ;

            // 累加bₖ·qₖ(x)
            for (int i = 0; i < t; i++) {
                if (coeffs[i] == null) coeffs[i] = BigInteger.ZERO;
                coeffs[i] = coeffs[i].add(b[k].multiply(q[i])).mod(p);
            }
        }

        return coeffs;
    }

    private BigInteger[] getFArray(int s, BigInteger M) throws Exception {
        BigInteger[] fArray = new BigInteger[s];
        for (int i = 0; i < s; i++) {
            StringBuilder stringBuilder = new StringBuilder();
            stringBuilder.append(M).append(s);
            for (int j = 0; j < i; j++) {
                stringBuilder.append(fArray[j].toString());
            }
            fArray[i] = H3(stringBuilder.toString()).toBigInteger();
        }
        return fArray;
    }

    private BigInteger f(BigInteger[] fArray, BigInteger x, int s) {
        BigInteger xPow = BigInteger.ONE;
        BigInteger result = BigInteger.ONE;
        for (int i = 0; i < s; i++) {
            result = result.add(fArray[i].multiply(xPow)).mod(p);
            xPow = xPow.multiply(x);
        }
        return result;
    }

    private BigInteger H0(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hashBytes = digest.digest(input.getBytes());
        return toBigInteger(hashBytes).mod(p);
    }

    private byte[] H1(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA3-384");
        byte[] hash384 = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        byte[] hash320 = new byte[40]; // 320 bits = 40 bytes
        System.arraycopy(hash384, 0, hash320, 0, 40); // 截取前320位
        return hash320;
    }

    private byte[] H2(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA3-256");
        byte[] hash256 = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        byte[] hash80 = new byte[10];
        System.arraycopy(hash256, 0, hash80, 0, 10);
        return hash80;
    }

    private Element H3(String input) throws Exception {
        byte[] bytes = input.getBytes(StandardCharsets.UTF_8);
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hashBytes = digest.digest(bytes);
        Element element = pairing.getZr().newElement();
        element.set(toBigInteger(hashBytes).mod(p));
        return element;
    }

    private BigInteger toBigInteger(byte[] hash) {
        return new BigInteger(1, hash);
    }

    private byte[] xor(byte[] a, byte[] b) {
        byte[] x = new byte[40];
        for (int i = 0; i < 40; i++) {
            x[i] = (byte) (a[i] ^ b[i]);
        }
        return x;
    }

    private byte[] concatArrays(byte[] arr1, byte[] arr2) {
        byte[] result = new byte[arr1.length + arr2.length];
        System.arraycopy(arr1, 0, result, 0, arr1.length); // 复制第一个数组
        System.arraycopy(arr2, 0, result, arr1.length, arr2.length); // 复制第二个数组
        return result;
    }

    private byte[] convertTo160Bit(BigInteger bigInt) {
        // 检查数值范围（无符号160位）
        BigInteger maxValue = new BigInteger("2").pow(160).subtract(BigInteger.ONE);
        if (bigInt.compareTo(maxValue) > 0 || bigInt.signum() < 0) {
            throw new IllegalArgumentException("数值必须为非负且不超过2^160-1");
        }

        byte[] rawBytes = bigInt.toByteArray();
        byte[] result = new byte[20]; // 160位 = 20字节

        // 处理前导零（大端序）
        int startPos = Math.max(20 - rawBytes.length, 0);
        System.arraycopy(rawBytes, 0, result, startPos, Math.min(rawBytes.length, 20));

        return result;
    }

    private BigInteger[] extract(byte[] temp) {
        byte[] M_ = new byte[20];
        byte[] r1_ = new byte[20];
        System.arraycopy(temp, 0, M_, 0, 20);
        System.arraycopy(temp, 20, r1_, 0, 20);
        // 使用1作为第一个参数，表示正数（无符号）
        BigInteger _M = new BigInteger(1, M_);
        BigInteger _r1 = new BigInteger(1, r1_);
        return new BigInteger[]{_M, _r1};
    }
}