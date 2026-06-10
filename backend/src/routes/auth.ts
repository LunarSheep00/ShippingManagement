import { Router } from 'express';
import jwt from 'jsonwebtoken';
import pool from '../config/database';

const router = Router();

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    console.log('=====================================');
    console.log('=== [后端] 收到登录请求 ===');
    console.log('[后端] 步骤 1: 接收参数');
    console.log('[后端] 用户名:', username);
    console.log('[后端] 密码:', password);
    console.log('[后端] 密码长度:', password ? password.length : 0);
    console.log('[后端] 请求时间:', new Date().toLocaleString('zh-CN'));

    if (!username || !password) {
      console.log('[后端] ✗ 参数验证失败：用户名或密码为空');
      return res.status(400).json({ message: '用户名和密码不能为空' });
    }

    console.log('[后端] ✓ 参数验证通过');
    console.log('=== [后端] 步骤 2: 查询数据库 ===');
    console.log('[后端] SQL 查询: SELECT * FROM `系统用户表` WHERE `用户名` = ?');
    console.log('[后端] 查询参数:', [username]);
    
    const [rows]: any = await pool.execute(
      'SELECT * FROM `系统用户表` WHERE `用户名` = ?',
      [username]
    );

    console.log('[后端] 数据库查询完成');
    console.log('[后端] 查询结果数量:', rows.length);

    if (rows.length === 0) {
      console.log('[后端] ✗ 用户不存在:', username);
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const user = rows[0];
    console.log('[后端] ✓ 找到用户');
    console.log('[后端] 用户数据:', {
      用户ID: user.用户ID,
      用户名: user.用户名,
      密码: user.密码,
      密码长度: user.密码 ? user.密码.length : 0,
      用户角色: user.用户角色,
      用户邮箱: user.用户邮箱,
      用户手机号: user.用户手机号
    });
    console.log('[后端] 开始密码比对...');
    console.log('[后端] 数据库密码:', user.密码);
    console.log('[后端] 输入密码:', password);
    console.log('[后端] 密码完全匹配:', user.密码 === password);
    console.log('[后端] 密码类型匹配:', typeof user.密码 === typeof password);
    console.log('[后端] 密码长度比较: 数据库', user.密码?.length, 'vs 输入', password?.length);

    // 明文密码比对（根据用户要求，不使用加密）
    if (user.密码 !== password) {
      console.log('密码不匹配！');
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    console.log('密码验证通过！');
    console.log('=== [后端] 步骤 3: 生成 JWT Token ===');
    
    const tokenPayload = { 
      userId: user.用户ID, 
      username: user.用户名, 
      role: user.用户角色 
    };
    console.log('[后端] Token payload:', tokenPayload);
    console.log('[后端] JWT_SECRET:', process.env.JWT_SECRET ? '已配置' : '使用默认值');
    console.log('[后端] JWT 过期时间:', process.env.JWT_EXPIRES_IN || '7d');
    
    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET || 'your_secret_key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
    );

    console.log('[后端] Token 生成成功');
    console.log('[后端] Token 长度:', token.length);
    console.log('[后端] Token 前缀:', token.substring(0, 30) + '...');
    
    console.log('=== [后端] 步骤 4: 构造响应数据 ===');
    const responseData = {
      user: {
        user_id: user.用户ID,
        username: user.用户名,
        email: user.用户邮箱,
        phone: user.用户手机号,
        user_role: user.用户角色
      },
      token
    };
    console.log('[后端] 响应用户信息:', responseData.user);
    console.log('[后端] 响应包含 token:', !!responseData.token);
    
    console.log('=== [后端] 步骤 5: 发送响应 ===');
    console.log('[后端] 登录成功！✓');
    console.log('=====================================');
    
    res.json(responseData);
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, password, email, phone, user_role } = req.body;

    console.log('=== 注册请求 ===');
    console.log('用户名:', username);
    console.log('密码:', password);
    console.log('密码长度:', password ? password.length : 0);
    console.log('邮箱:', email);
    console.log('手机:', phone);
    console.log('角色:', user_role);

    if (!username || !password || !user_role) {
      return res.status(400).json({ message: '用户名、密码和角色不能为空' });
    }

    // 检查用户是否存在
    const [existing]: any = await pool.execute(
      'SELECT `用户名` FROM `系统用户表` WHERE `用户名` = ?',
      [username]
    );

    if (existing.length > 0) {
      console.log('用户名已存在:', username);
      return res.status(400).json({ message: '用户名已存在' });
    }

    // 插入新用户（明文密码存储，根据用户要求不使用加密）
    console.log('准备插入用户，密码为明文:', password);
    const [result]: any = await pool.execute(
      'INSERT INTO `系统用户表` (`用户名`, `密码`, `用户邮箱`, `用户手机号`, `用户角色`) VALUES (?, ?, ?, ?, ?)',
      [username, password, email || null, phone || null, user_role]
    );

    console.log('注册成功，新用户ID:', result.insertId);
    res.json({ message: '注册成功' });
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取个人信息（需要认证）
import { authMiddleware } from '../middleware/auth';

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    
    const [rows]: any = await pool.execute(
      'SELECT `用户ID`, `用户名`, `用户邮箱`, `用户手机号`, `用户角色`, `创建时间` FROM `系统用户表` WHERE `用户ID` = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const user = rows[0];
    res.json({
      user_id: user.用户ID,
      username: user.用户名,
      user_email: user.用户邮箱,
      user_phone: user.用户手机号,
      user_role: user.用户角色,
      created_at: user.创建时间
    });
  } catch (error) {
    console.error('获取个人信息错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新个人信息（需要认证）
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    const { user_email, user_phone } = req.body;

    await pool.execute(
      'UPDATE `系统用户表` SET `用户邮箱` = ?, `用户手机号` = ? WHERE `用户ID` = ?',
      [user_email || null, user_phone || null, userId]
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新个人信息错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 修改密码（需要认证）
router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user.userId;
    let { old_password, new_password } = req.body;
    old_password = typeof old_password === 'string' ? old_password.trim() : old_password;
    new_password = typeof new_password === 'string' ? new_password.trim() : new_password;

    if (!old_password || !new_password) {
      return res.status(400).json({ message: '原密码和新密码不能为空' });
    }

    if (new_password.length < 3 || new_password.length > 20) {
      return res.status(400).json({ message: '新密码长度需为3-20位' });
    }

    // 验证原密码
    const [rows]: any = await pool.execute(
      'SELECT `密码` FROM `系统用户表` WHERE `用户ID` = ?',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }

    const user = rows[0];
    if (user.密码 !== old_password) {
      return res.status(401).json({ message: '原密码错误' });
    }

    // 更新密码
    const [result]: any = await pool.execute(
      'UPDATE `系统用户表` SET `密码` = ? WHERE `用户ID` = ?',
      [new_password, userId]
    );

    if (result.affectedRows && result.affectedRows > 0) {
      res.json({ message: '密码修改成功' });
    } else {
      res.status(500).json({ message: '密码未更新，请稍后重试' });
    }
  } catch (error) {
    console.error('修改密码错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
