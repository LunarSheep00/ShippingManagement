import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware, adminOnly } from '../middleware/auth';
import { toMySQLDate } from '../utils/dateFormat';

const router = Router();

// 所有路由都需要认证
router.use(authMiddleware);

// ==================== 船员管理 ====================

// 获取所有船员
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `船员表` ORDER BY `船员ID` DESC');
    
    const crews = (rows as any[]).map(row => ({
      crew_id: row.船员ID,
      crew_name: row.船员姓名,
      crew_position: row.船员职位,
      certificate_info: row['船员证书（名称及编号）'],
      certificate_expiry: row.证书有效期
    }));
    
    res.json(crews);
  } catch (error) {
    console.error('获取船员列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建船员（仅管理员）
router.post('/', adminOnly, async (req, res) => {
  try {
    const { crew_name, crew_position, certificate_info, certificate_expiry } = req.body;

    // 转换日期格式为MySQL DATE格式
    const mysqlCertificateExpiry = certificate_expiry ? toMySQLDate(certificate_expiry) : null;

    const [result]: any = await pool.execute(
      'INSERT INTO `船员表` (`船员姓名`, `船员职位`, `船员证书（名称及编号）`, `证书有效期`) VALUES (?, ?, ?, ?)',
      [crew_name, crew_position, certificate_info || null, mysqlCertificateExpiry]
    );

    res.status(201).json({ crew_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建船员错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新船员（仅管理员）
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const { crew_id, created_at, ...updateData } = req.body;

    const fieldMap: any = {
      crew_name: '船员姓名',
      crew_position: '船员职位',
      certificate_info: '船员证书（名称及编号）',
      certificate_expiry: '证书有效期'
    };

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await pool.execute(`UPDATE \`船员表\` SET ${fields} WHERE \`船员ID\` = ?`, values);
    }
    
    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新船员错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除船员（仅管理员）
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `船员表` WHERE `船员ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除船员错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 排班管理 ====================

// 获取所有排班
router.get('/schedules', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        s.排班ID,
        s.所属船舶ID,
        s.所属船员ID,
        s.排班日期,
        s.班次类型,
        c.船员姓名,
        sh.船舶名称
      FROM \`船员排班表\` s
      LEFT JOIN \`船员表\` c ON s.\`所属船员ID\` = c.\`船员ID\`
      LEFT JOIN \`船舶表\` sh ON s.\`所属船舶ID\` = sh.\`船舶ID\`
      ORDER BY s.\`排班日期\` DESC
    `);
    
    const schedules = (rows as any[]).map(row => ({
      schedule_id: row.排班ID,
      ship_id: row.所属船舶ID,
      crew_id: row.所属船员ID,
      schedule_date: row.排班日期,
      shift_type: row.班次类型,
      crew_name: row.船员姓名,
      ship_name: row.船舶名称
    }));
    
    res.json(schedules);
  } catch (error) {
    console.error('获取排班列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建排班（仅管理员）
router.post('/schedules', adminOnly, async (req, res) => {
  try {
    const { ship_id, crew_id, schedule_date, shift_type } = req.body;

    // 转换日期格式为MySQL DATE格式
    const mysqlScheduleDate = toMySQLDate(schedule_date);

    const [result]: any = await pool.execute(
      'INSERT INTO `船员排班表` (`所属船舶ID`, `所属船员ID`, `排班日期`, `班次类型`) VALUES (?, ?, ?, ?)',
      [ship_id, crew_id, mysqlScheduleDate, shift_type]
    );

    res.status(201).json({ schedule_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建排班错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新排班（仅管理员）
router.put('/schedules/:id', adminOnly, async (req, res) => {
  try {
    const { ship_id, crew_id, schedule_date, shift_type } = req.body;

    const fields: string[] = [];
    const values: any[] = [];

    if (ship_id !== undefined) { fields.push('`所属船舶ID` = ?'); values.push(ship_id); }
    if (crew_id !== undefined) { fields.push('`所属船员ID` = ?'); values.push(crew_id); }
    if (schedule_date !== undefined) { fields.push('`排班日期` = ?'); values.push(toMySQLDate(schedule_date)); }
    if (shift_type !== undefined) { fields.push('`班次类型` = ?'); values.push(shift_type); }

    if (fields.length === 0) {
      return res.status(400).json({ message: '无可更新字段' });
    }

    values.push(req.params.id);
    await pool.execute(
      `UPDATE \`船员排班表\` SET ${fields.join(', ')} WHERE \`排班ID\` = ?`,
      values
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新排班错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除排班（仅管理员）
router.delete('/schedules/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `船员排班表` WHERE `排班ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除排班错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 考勤管理 ====================

// 获取所有考勤记录
router.get('/attendances', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT 
        a.考勤ID,
        a.所属船员ID,
        a.考勤日期,
        a.出勤状态,
        c.船员姓名
      FROM \`船员考勤表\` a
      LEFT JOIN \`船员表\` c ON a.\`所属船员ID\` = c.\`船员ID\`
      ORDER BY a.\`考勤日期\` DESC
    `);
    
    const attendances = (rows as any[]).map(row => ({
      attendance_id: row.考勤ID,
      crew_id: row.所属船员ID,
      attendance_date: row.考勤日期,
      attendance_status: row.出勤状态,
      crew_name: row.船员姓名
    }));
    
    res.json(attendances);
  } catch (error) {
    console.error('获取考勤列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建考勤记录（仅管理员）
router.post('/attendances', adminOnly, async (req, res) => {
  try {
    const { crew_id, attendance_date, attendance_status } = req.body;

    // 转换日期格式为MySQL DATE格式
    const mysqlAttendanceDate = toMySQLDate(attendance_date);

    const [result]: any = await pool.execute(
      'INSERT INTO `船员考勤表` (`所属船员ID`, `考勤日期`, `出勤状态`) VALUES (?, ?, ?)',
      [crew_id, mysqlAttendanceDate, attendance_status]
    );

    res.status(201).json({ attendance_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建考勤错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新考勤记录（仅管理员）
router.put('/attendances/:id', adminOnly, async (req, res) => {
  try {
    const { crew_id, attendance_date, attendance_status } = req.body;

    const fields: string[] = [];
    const values: any[] = [];

    if (crew_id !== undefined) { fields.push('`所属船员ID` = ?'); values.push(crew_id); }
    if (attendance_date !== undefined) { fields.push('`考勤日期` = ?'); values.push(toMySQLDate(attendance_date)); }
    if (attendance_status !== undefined) { fields.push('`出勤状态` = ?'); values.push(attendance_status); }

    if (fields.length === 0) {
      return res.status(400).json({ message: '无可更新字段' });
    }

    values.push(req.params.id);
    await pool.execute(
      `UPDATE \`船员考勤表\` SET ${fields.join(', ')} WHERE \`考勤ID\` = ?`,
      values
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新考勤错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除考勤记录（仅管理员）
router.delete('/attendances/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `船员考勤表` WHERE `考勤ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除考勤错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
