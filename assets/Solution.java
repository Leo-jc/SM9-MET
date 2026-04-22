package SM9IBEMET;

import it.unisa.dia.gas.jpbc.Element;
import it.unisa.dia.gas.jpbc.Field;
import it.unisa.dia.gas.jpbc.Pairing;
import it.unisa.dia.gas.plaf.jpbc.pairing.PairingFactory;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.stream.IntStream;


public class Solution {
    static Element P1;
    static Element P2;
    static int lamda;
    static BigInteger p;
    static Element g1;
    static Element g2;
    static Element alpha;
    static Element beta;
    static Element P_pub;
    static Element[] d1 = new Element[1001];
    static Element[] d2 = new Element[1001];
    static Pairing pairing;

    static Element[] C1 = new Element[1001];
    static byte[][] C2 = new byte[1001][];
    static Element[] C3 = new Element[1001];
    static byte[][] C4 = new byte[1001][];
    static byte[][] C5 = new byte[1001][];

    public static void setUp() {
        try {
            // 1. 安全初始化配对参数（替换为您的实际参数文件）
            pairing = PairingFactory.getPairing("f.properties");

            // 2. 安全获取G1群对象
            Field G1 = pairing.getG1();
            Field G2 = pairing.getG2();

            // 3. 获取阶数并转换为BigInteger
            P1 = G1.newRandomElement();
            P2 = G2.newRandomElement();
            p = G1.getOrder();
            lamda = 80;
            alpha =pairing.getZr().newRandomElement();
            beta = pairing.getZr().newRandomElement();
            P_pub=P1.duplicate().mulZn(alpha);
            g1=pairing.pairing(P1.duplicate().mulZn(alpha),P2);
            g2=pairing.pairing(P1.duplicate().mulZn(beta),P2);
            // 4. 验证阶数有效性
            if (p.compareTo(BigInteger.valueOf(1)) < 0) {
                throw new ArithmeticException("无效的群阶数: " + p);
            }
            // 5. 使用阶数
            System.out.println("G1群阶(元素数量): " + p);
            System.out.println("阶数长度(比特): " +p.bitLength());
            System.out.println("安全等级：" + lamda);
            System.out.println("私钥(alpha,beta):"+alpha+","+beta);

        } catch (Exception e) {
            System.err.println("错误: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public static void keyGen(String ID,int n) throws Exception {
        Element HID = pairing.getZr().newElement().set(H0(ID));
        d1[n] = P2.duplicate().mulZn(alpha.duplicate().div(alpha.duplicate().add(HID)));
        d2[n] =P2.duplicate().mulZn(beta.duplicate().div(alpha.duplicate().add(HID)));
    }

    public static void encrypt(String ID,int n, BigInteger M, int s) throws Exception {
        BigInteger[] fArray = getFArray(s, M);
        Element A = pairing.getZr().newRandomElement();
        Element r1 = pairing.getZr().newRandomElement();
        Element r2 = pairing.getZr().newRandomElement();
        Element HID = pairing.getZr().newElement().set(H0(ID));
        Element pp=P_pub.duplicate().add(P1.duplicate().mulZn(HID));
        C1[n] = pp.duplicate().mulZn(r1);
        C2[n] = xor(H1(g1.duplicate().powZn(r1).toString()), concatArrays(convertTo160Bit(M), convertTo160Bit(r1.toBigInteger())));

        C3[n] = pp.duplicate().mulZn(r2);
        String string = g2.duplicate().powZn(r2).toString();
        C4[n] = xor(H1(string), concatArrays(convertTo160Bit(A.toBigInteger()), convertTo160Bit(f(fArray, A.toBigInteger(), s))));
        StringBuilder stringBuilder = new StringBuilder();
        stringBuilder.append(s).append(C1[n]).append(Arrays.toString(C2[n])).append(C3[n]).append(Arrays.toString(C4[n])).append(string);
        for (int i = 0; i < s; i++) {
            stringBuilder.append(fArray[i].toString());
        }
        C5[n] = H2(stringBuilder.toString());
    }

    public static void decrypt(String ID,int n, int s) throws Exception {
        byte[] temp = xor(C2[n], H1(pairing.pairing(C1[n],d1[n]).toString()));
        BigInteger[] result;
        BigInteger M_, r1_;
        result = extract(temp);
        M_ = result[0];
        r1_ = result[1];
        String string=pairing.pairing(C3[n],d2[n]).toString();
        temp = xor(C4[n], H1(string));
        result = extract(temp);
        BigInteger A_, fA_;
        A_ = result[0];
        fA_ = result[1];
        BigInteger[] fArray_ = getFArray(s, M_);
        StringBuilder stringBuilder = new StringBuilder();
        stringBuilder.append(s).append(C1[n]).append(Arrays.toString(C2[n])).append(C3[n]).append(Arrays.toString(C4[n])).append(string);
        for (int j = 0; j < s; j++) {
            stringBuilder.append(fArray_[j].toString());
        }
        byte[] C5_=H2(stringBuilder.toString());
        Element HID = pairing.getZr().newElement().set(H0(ID));
        if (C1[n].isEqual((P_pub.duplicate().add(P1.duplicate().mulZn(HID))).duplicate().mul(r1_)) && f(fArray_, A_, s).equals(fA_) && Arrays.equals(C5[n], C5_)) {
//            System.out.println("解密结果M_: " + M_);
        } else {
            System.out.println("密文错误");
        }
    }

    public static boolean test(int s) throws Exception {
        BigInteger[] A = new BigInteger[s];
        BigInteger[] fA = new BigInteger[s];
        String[] pairingStr = new String[s];
        IntStream.range(0, s).parallel().forEach(i -> {
            pairingStr[i] = pairing.pairing(C3[i], d2[i]).toString();
            byte[] temp = null; // 移除toString()
            try {
                temp = xor(C4[i], H1(pairingStr[i]));
            } catch (Exception e) {
                throw new RuntimeException(e);
            }
            // 复用结果数组（减少对象分配）
            BigInteger[] reusable=extract(temp);  // 修改extract方法直接填充数组
            A[i] = reusable[0];
            fA[i] = reusable[1];
        });
        BigInteger[] solution = interpolate(A, fA, p);
        solution[0]=solution[0].subtract(BigInteger.ONE);
        StringBuilder stringBuilder = new StringBuilder();
        for (int i = 0; i < s; i++) {stringBuilder.append(solution[i].toString());}
        String string = stringBuilder.toString();
        for(int i = 0; i < s; i++){
            stringBuilder = new StringBuilder();
            stringBuilder.append(s).append(C1[i]).append(Arrays.toString(C2[i])).append(C3[i]).append(Arrays.toString(C4[i])).append(pairingStr[i]).append(string);
            byte[] C5_=H2(stringBuilder.toString());
            if(!Arrays.equals(C5[i], C5_)){
                return false;
            }
        }
        return true;
    }

    public static BigInteger[] interpolate(BigInteger[] A, BigInteger[] y, BigInteger p) {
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

    private static BigInteger[] extract(byte[] temp) {
        byte[] M_ = new byte[20];
        System.arraycopy(temp, 0, M_, 0, 20);
        byte[] r1_ = new byte[20];
        System.arraycopy(temp, 20, r1_, 0, 20);
        BigInteger _M = new BigInteger(M_);
        BigInteger _r1 = new BigInteger(r1_);
        return new BigInteger[]{_M,_r1};
    }

    private static BigInteger[] getFArray(int s, BigInteger M) throws Exception {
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

    public static BigInteger f(BigInteger[] fArray, BigInteger A, int s) {
        BigInteger x = BigInteger.ONE;
        BigInteger result = BigInteger.ONE;
        for (int i = 0; i < s; i++) {
            result = result.add(fArray[i].multiply(x)).mod(p);
            x = x.multiply(A);
        }
        return result;
    }

    public static byte[] xor(byte[] a, byte[] b) {
        byte[] x = new byte[40];
        for (int i = 0; i < 40; i++) {
            x[i] = (byte) (a[i] ^ b[i]);
        }
        return x;
    }

    public static byte[] concatArrays(byte[] arr1, byte[] arr2) {
        byte[] result = new byte[arr1.length + arr2.length];
        System.arraycopy(arr1, 0, result, 0, arr1.length); // 复制第一个数组
        System.arraycopy(arr2, 0, result, arr1.length, arr2.length); // 复制第二个数组
        return result;
    }

    public static byte[] convertTo160Bit(BigInteger bigInt) {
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

    //H0函数为将任意长度bit串映射到Zp
    public static BigInteger H0(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] hashBytes = digest.digest(input.getBytes());
        return toBigInteger(hashBytes).mod(p);
    }

    //H1函数为将任意长度bit串映射到320bit长度的bit串
    public static byte[] H1(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA3-384");
        byte[] hash384 = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        byte[] hash320 = new byte[40]; // 320 bits = 40 bytes
        System.arraycopy(hash384, 0, hash320, 0, 40); // 截取前320位
        return hash320;
    }

    //H2函数为将任意长度bit串映射到80bit长度的bit串
    public static byte[] H2(String input) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA3-256");
        byte[] hash256 = digest.digest(input.getBytes(StandardCharsets.UTF_8));
        byte[] hash80 = new byte[10];
        System.arraycopy(hash256, 0, hash80, 0, 10);
        return hash80;
    }

    //H3函数为将任意长度bit串映射到Zp
    public static Element H3(String input) throws Exception {
        byte[] bytes = input.getBytes(StandardCharsets.UTF_8);
        return pairing.getZr().newElementFromHash(bytes,0,bytes.length);
    }

    public static BigInteger toBigInteger(byte[] hash) {
        return new BigInteger(1, hash);
    }

    public static void main(String[] args) throws Exception {
        System.out.println("SM9IBEMET");
        setUp();
        for (int i = 0; i < 500; i++) {
            keyGen("hid", i);
        }
        Element M = pairing.getZr().newRandomElement();

        int[] testTimes = {50, 100, 150, 200, 250, 300, 350, 400, 450, 500};
        double[] encryptTime=new double[testTimes.length];
        double[] decryptTime=new double[testTimes.length];
        double[] equalityTestTime=new double[testTimes.length];
        for (int i = 0; i < testTimes.length; i++) {
            System.out.println("第"+(i+1)+"次："+"测试密文数量：" + testTimes[i]);

            Thread.sleep(2000);
            System.out.println("第"+(i+1)+"次："+"加密开始~");
            long start = System.currentTimeMillis();
            for (int j = 0; j < testTimes[i]; j++) {
                encrypt("hid", j, M.toBigInteger(), 100);
            }
            long end = System.currentTimeMillis();
            System.out.println("第"+(i+1)+"次："+"加密结束");
            encryptTime[i]=(double) (end - start);

            Thread.sleep(2000);
            System.out.println("第"+(i+1)+"次："+"解密开始~");
            start = System.currentTimeMillis();
            for(int j=0;j<testTimes[i];j++){
                decrypt("hid",j,100);
            }
            end = System.currentTimeMillis();
            System.out.println("第"+(i+1)+"次："+"解密结束");
            decryptTime[i]=(double) (end - start);

            for(int j=0;j<testTimes[i];j++){
                encrypt("hid", j, M.toBigInteger(), testTimes[i]);
            }
            Thread.sleep(2000);
            System.out.println("第"+(i+1)+"次："+"等值测试开始~");
            start = System.currentTimeMillis();
            if (!test(testTimes[i])) System.out.println("error");
            end = System.currentTimeMillis();
            System.out.println("第"+(i+1)+"次："+"等值测试结束");
            equalityTestTime[i]=(double) (end - start);
        }
        for (int i = 0; i < testTimes.length; i++) {
            System.out.println("第"+(i+1)+"次："+" 加密时间："+encryptTime[i]+" 解密时间："+decryptTime[i]+" 等式测试时间："+equalityTestTime[i]);
        }
    }
}
