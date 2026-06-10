import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware, adminOnly } from '../middleware/auth';
import { toMySQLDateTime, toMySQLDate } from '../utils/dateFormat';

const router = Router();

// 所有路由都需要认证
router.use(authMiddleware);

/** 验证IMO编号格式：必须为正好7位纯数字 */
function validateIMO(value: unknown): boolean {
  return /^\d{7}$/.test(String(value));
}

// 获取所有船舶
router.get('/', async (req, res) => {
  try {
    const { status, search } = req.query;

    let query = 'SELECT * FROM `船舶表` WHERE 1=1';
    const params: any[] = [];

    if (status) {
      query += ' AND `船舶状态` = ?';
      params.push(status);
    }

    if (search) {
      query += ' AND (`船舶名称` LIKE ? OR CONVERT(`IMO编号`, CHAR) LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY `船舶ID` DESC';

    const [rows] = await pool.execute(query, params);

    // 转换字段名为英文返回给前端
    const ships = (rows as any[]).map(row => ({
      ship_id: row.船舶ID,
      ship_name: row.船舶名称,
      imo_number: String(row.IMO编号),
      ship_type: row.船舶类型,
      gross_tonnage: row.总吨位,
      ship_length: row.船舶长度,
      ship_width: row.船舶宽度,
      draft_depth: row.吃水深度,
      build_year: row.建造年份,
      flag_country: row.船旗国,
      ship_status: row.船舶状态
    }));

    res.json(ships);
  } catch (error) {
    console.error('获取船舶列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取单个船舶
router.get('/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(
      'SELECT * FROM `船舶表` WHERE `船舶ID` = ?',
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '船舶不存在' });
    }

    const row = rows[0];
    const ship = {
      ship_id: row.船舶ID,
      ship_name: row.船舶名称,
      imo_number: String(row.IMO编号),
      ship_type: row.船舶类型,
      gross_tonnage: row.总吨位,
      ship_length: row.船舶长度,
      ship_width: row.船舶宽度,
      draft_depth: row.吃水深度,
      build_year: row.建造年份,
      flag_country: row.船旗国,
      ship_status: row.船舶状态
    };

    res.json(ship);
  } catch (error) {
    console.error('获取船舶详情错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建船舶（仅管理员）
router.post('/', adminOnly, async (req, res) => {
  try {
    const {
      ship_name, imo_number, ship_type, gross_tonnage,
      ship_length, ship_width, draft_depth, build_year,
      flag_country, ship_status
    } = req.body;

    // 验证IMO编号格式
    if (!imo_number || !validateIMO(imo_number)) {
      return res.status(400).json({ message: '输入了非法的IMO号' });
    }

    const [result]: any = await pool.execute(
      `INSERT INTO \`船舶表\` (\`船舶名称\`, \`IMO编号\`, \`船舶类型\`, \`总吨位\`,
       \`船舶长度\`, \`船舶宽度\`, \`吃水深度\`, \`建造年份\`, \`船旗国\`, \`船舶状态\`)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ship_name, Number(imo_number), ship_type, gross_tonnage || null,
       ship_length || null, ship_width || null, draft_depth || null, build_year || null,
       flag_country || null, ship_status]
    );

    res.status(201).json({ ship_id: result.insertId, message: '创建成功' });
  } catch (error: any) {
    console.error('创建船舶错误:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'IMO编号已存在' });
    } else {
      res.status(500).json({ message: '服务器错误' });
    }
  }
});

// 更新船舶（仅管理员）
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const { ship_id, created_at, imo_number, ...updateData } = req.body;

    // 如果传入了IMO编号，验证格式
    if (imo_number !== undefined) {
      if (!validateIMO(imo_number)) {
        return res.status(400).json({ message: '输入了非法的IMO号' });
      }
      updateData.imo_number = Number(imo_number);
    }

    // 字段映射：英文 -> 中文
    const fieldMap: any = {
      ship_name: '船舶名称',
      imo_number: 'IMO编号',
      ship_type: '船舶类型',
      gross_tonnage: '总吨位',
      ship_length: '船舶长度',
      ship_width: '船舶宽度',
      draft_depth: '吃水深度',
      build_year: '建造年份',
      flag_country: '船旗国',
      ship_status: '船舶状态'
    };

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await pool.execute(
        `UPDATE \`船舶表\` SET ${fields} WHERE \`船舶ID\` = ?`,
        values
      );
    }

    res.json({ message: '更新成功' });
  } catch (error: any) {
    console.error('更新船舶错误:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'IMO编号已存在' });
    } else {
      res.status(500).json({ message: '服务器错误' });
    }
  }
});

// 删除船舶（仅管理员）
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `船舶表` WHERE `船舶ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除船舶错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取船舶维护记录
router.get('/:id/maintenance', async (req, res) => {
  try {
    const { type, start, end } = req.query as any;

    let query = 'SELECT * FROM `船舶维护记录表` WHERE `所属船舶ID` = ?';
    const params: any[] = [req.params.id];

    if (type) {
      query += ' AND `维护类型` LIKE ?';
      params.push(`%${type}%`);
    }

    if (start) {
      query += ' AND `维护日期` >= ?';
      params.push(start);
    }

    if (end) {
      query += ' AND `维护日期` <= ?';
      params.push(end);
    }

    query += ' ORDER BY `维护日期` DESC';

    const [rows] = await pool.execute(query, params);
    
    const records = (rows as any[]).map(row => ({
      maintenance_id: row.维护记录ID,
      ship_id: row.所属船舶ID,
      maintenance_date: row.维护日期,
      maintenance_type: row.维护类型,
      maintenance_description: row.维护详细描述,
      maintenance_cost: row.维护费用
    }));
    
    res.json(records);
  } catch (error) {
    console.error('获取维护记录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 添加维护记录（仅管理员）
router.post('/:id/maintenance', adminOnly, async (req, res) => {
  try {
    const { maintenance_date, maintenance_type, maintenance_description, maintenance_cost } = req.body;

    // 转换日期格式为MySQL DATETIME格式
    const mysqlMaintenanceDate = toMySQLDateTime(maintenance_date);

    await pool.execute(
      `INSERT INTO \`船舶维护记录表\` (\`所属船舶ID\`, \`维护日期\`, \`维护类型\`, \`维护详细描述\`, \`维护费用\`)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, mysqlMaintenanceDate, maintenance_type, maintenance_description || null, maintenance_cost || null]
    );

    res.status(201).json({ message: '添加成功' });
  } catch (error) {
    console.error('添加维护记录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除维护记录（仅管理员）
router.delete('/maintenance/:maintenanceId', adminOnly, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM `船舶维护记录表` WHERE `维护记录ID` = ?',
      [req.params.maintenanceId]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除维护记录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新维护记录（仅管理员）
router.put('/maintenance/:maintenanceId', adminOnly, async (req, res) => {
  try {
    const { maintenance_type, maintenance_date, maintenance_description, maintenance_cost } = req.body;

    const fields: string[] = [];
    const values: any[] = [];

    if (maintenance_type !== undefined) { fields.push('`维护类型` = ?'); values.push(maintenance_type); }
    if (maintenance_date !== undefined) { fields.push('`维护日期` = ?'); values.push(toMySQLDateTime(maintenance_date)); }
    if (maintenance_description !== undefined) { fields.push('`维护详细描述` = ?'); values.push(maintenance_description || null); }
    if (maintenance_cost !== undefined) { fields.push('`维护费用` = ?'); values.push(maintenance_cost || null); }

    if (fields.length === 0) {
      return res.status(400).json({ message: '无可更新字段' });
    }

    values.push(req.params.maintenanceId);

    await pool.execute(
      `UPDATE \`船舶维护记录表\` SET ${fields.join(', ')} WHERE \`维护记录ID\` = ?`,
      values
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新维护记录错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取船舶证书
router.get('/:id/certificates', async (req, res) => {
  try {
    const { type, expiry_start, expiry_end } = req.query as any;

    let query = 'SELECT * FROM `船舶证书表` WHERE `所属船舶ID` = ?';
    const params: any[] = [req.params.id];

    if (type) {
      query += ' AND `证书类型` LIKE ?';
      params.push(`%${type}%`);
    }

    if (expiry_start) {
      query += ' AND `失效日期` >= ?';
      params.push(expiry_start);
    }

    if (expiry_end) {
      query += ' AND `失效日期` <= ?';
      params.push(expiry_end);
    }

    query += ' ORDER BY `失效日期` ASC';

    const [rows] = await pool.execute(query, params);
    
    const certificates = (rows as any[]).map(row => ({
      certificate_id: row.证书ID,
      ship_id: row.所属船舶ID,
      certificate_type: row.证书类型,
      issue_date: row.颁发日期,
      expiry_date: row.失效日期,
      reminder_days: row.到期提前提醒天数
    }));
    
    res.json(certificates);
  } catch (error) {
    console.error('获取证书错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 添加证书（仅管理员）
router.post('/:id/certificates', adminOnly, async (req, res) => {
  try {
    const { certificate_type, issue_date, expiry_date, reminder_days } = req.body;

    // 转换日期格式为MySQL DATE格式
    const mysqlIssueDate = toMySQLDate(issue_date);
    const mysqlExpiryDate = toMySQLDate(expiry_date);

    await pool.execute(
      `INSERT INTO \`船舶证书表\` (\`所属船舶ID\`, \`证书类型\`, \`颁发日期\`, \`失效日期\`, \`到期提前提醒天数\`)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, certificate_type, mysqlIssueDate, mysqlExpiryDate, reminder_days || 30]
    );

    res.status(201).json({ message: '添加成功' });
  } catch (error) {
    console.error('添加证书错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除证书（仅管理员）
router.delete('/certificates/:certificateId', adminOnly, async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM `船舶证书表` WHERE `证书ID` = ?',
      [req.params.certificateId]
    );

    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除证书错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新证书（仅管理员）
router.put('/certificates/:certificateId', adminOnly, async (req, res) => {
  try {
    const { certificate_type, issue_date, expiry_date, reminder_days } = req.body;

    const fields: string[] = [];
    const values: any[] = [];

    if (certificate_type !== undefined) { fields.push('`证书类型` = ?'); values.push(certificate_type); }
    if (issue_date !== undefined) { fields.push('`颁发日期` = ?'); values.push(toMySQLDate(issue_date)); }
    if (expiry_date !== undefined) { fields.push('`失效日期` = ?'); values.push(toMySQLDate(expiry_date)); }
    if (reminder_days !== undefined) { fields.push('`到期提前提醒天数` = ?'); values.push(reminder_days || 30); }

    if (fields.length === 0) {
      return res.status(400).json({ message: '无可更新字段' });
    }

    values.push(req.params.certificateId);

    await pool.execute(
      `UPDATE \`船舶证书表\` SET ${fields.join(', ')} WHERE \`证书ID\` = ?`,
      values
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新证书错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
