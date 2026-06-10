import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware, adminOnly } from '../middleware/auth';
import { toMySQLDateTime } from '../utils/dateFormat';

const router = Router();

// 所有路由都需要认证
router.use(authMiddleware);

// ==================== 港口管理 ====================

// 获取所有港口
router.get('/ports', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `港口表` ORDER BY `港口中文名`');
    
    const ports = (rows as any[]).map(row => ({
      port_id: row.港口ID,
      port_code: row.港口五字码,
      country_code: row.国家代码,
      port_name_en: row.港口英文名,
      port_name_cn: row.港口中文名,
      latitude: row.纬度,
      longitude: row.经度,
      port_type: row.港口类型,
      province: row.所属省份
    }));
    
    res.json(ports);
  } catch (error) {
    console.error('获取港口列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 航线管理 ====================

// 获取所有航线
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `航线表` ORDER BY `航线ID` DESC');
    
    const routes = (rows as any[]).map(row => ({
      route_id: row.航线ID,
      start_port_id: row.起点港口ID,
      end_port_id: row.终点港口ID,
      route_description: row.航线说明
    }));
    
    res.json(routes);
  } catch (error) {
    console.error('获取航线列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建航线（仅管理员）
router.post('/', adminOnly, async (req, res) => {
  try {
    const { start_port_id, end_port_id, route_description, track_coords } = req.body;

    const [result]: any = await pool.execute(
      'INSERT INTO `航线表` (`起点港口ID`, `终点港口ID`, `航线说明`, `航迹坐标`) VALUES (?, ?, ?, ?)',
      [start_port_id, end_port_id, route_description, track_coords != null ? JSON.stringify(track_coords) : null]
    );

    res.status(201).json({ route_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建航线错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新航线（仅管理员）
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const { route_id, created_at, ...updateData } = req.body;

    const fieldMap: any = {
      start_port_id:     '起点港口ID',
      end_port_id:       '终点港口ID',
      route_description: '航线说明',
      track_coords:      '航迹坐标',
    };

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => key === 'track_coords'
        ? (updateData[key] != null ? JSON.stringify(updateData[key]) : null)
        : updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await pool.execute(`UPDATE \`航线表\` SET ${fields} WHERE \`航线ID\` = ?`, values);
    }
    
    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新航线错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除航线（仅管理员）
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `航线表` WHERE `航线ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除航线错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 航行计划管理 ====================

// 获取所有航行计划
router.get('/voyages', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `航行计划表` ORDER BY `计划出发时间` DESC');
    
    const voyages = (rows as any[]).map(row => ({
      voyage_plan_id: row.航行计划ID,
      ship_id: row.计划船舶ID,
      route_id: row.计划航线ID,
      planned_departure: row.计划出发时间,
      planned_arrival: row.计划到达时间,
      actual_arrival: row.实际到港时间
    }));
    
    res.json(voyages);
  } catch (error) {
    console.error('获取航行计划列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建航行计划（仅管理员）
router.post('/voyages', adminOnly, async (req, res) => {
  try {
    const { ship_id, route_id, planned_departure, planned_arrival, actual_arrival } = req.body;

    // 转换日期格式为MySQL DATETIME格式
    const mysqlPlannedDeparture = toMySQLDateTime(planned_departure);
    const mysqlPlannedArrival = toMySQLDateTime(planned_arrival);
    const mysqlActualArrival = actual_arrival ? toMySQLDateTime(actual_arrival) : null;

    const [result]: any = await pool.execute(
      `INSERT INTO \`航行计划表\` (\`计划船舶ID\`, \`计划航线ID\`, \`计划出发时间\`, \`计划到达时间\`, \`实际到港时间\`)
       VALUES (?, ?, ?, ?, ?)`,
      [ship_id, route_id, mysqlPlannedDeparture, mysqlPlannedArrival, mysqlActualArrival]
    );

    res.status(201).json({ voyage_plan_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建航行计划错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新航行计划（仅管理员）
router.put('/voyages/:id', adminOnly, async (req, res) => {
  try {
    const { voyage_plan_id, created_at, ...updateData } = req.body;

    // 转换日期格式为MySQL DATETIME格式
    if (updateData.planned_departure) {
      updateData.planned_departure = toMySQLDateTime(updateData.planned_departure);
    }
    if (updateData.planned_arrival) {
      updateData.planned_arrival = toMySQLDateTime(updateData.planned_arrival);
    }
    if (updateData.actual_arrival) {
      updateData.actual_arrival = toMySQLDateTime(updateData.actual_arrival);
    }

    const fieldMap: any = {
      ship_id: '计划船舶ID',
      route_id: '计划航线ID',
      planned_departure: '计划出发时间',
      planned_arrival: '计划到达时间',
      actual_arrival: '实际到港时间'
    };

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await pool.execute(`UPDATE \`航行计划表\` SET ${fields} WHERE \`航行计划ID\` = ?`, values);
    }
    
    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新航行计划错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除航行计划（仅管理员）
router.delete('/voyages/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `航行计划表` WHERE `航行计划ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除航行计划错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 调度指令管理 ====================

// 获取所有调度指令
router.get('/dispatches', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `调度指令表` ORDER BY `调度时间` DESC');
    
    const dispatches = (rows as any[]).map(row => ({
      dispatch_id: row.调度ID,
      ship_id: row.被调度船舶ID,
      dispatch_time: row.调度时间,
      dispatch_description: row.调度详细说明
    }));
    
    res.json(dispatches);
  } catch (error) {
    console.error('获取调度指令列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建调度指令（仅管理员）
router.post('/dispatches', adminOnly, async (req, res) => {
  try {
    const { ship_id, dispatch_time, dispatch_description } = req.body;

    // 转换日期格式为MySQL DATETIME格式
    const mysqlDispatchTime = toMySQLDateTime(dispatch_time);

    const [result]: any = await pool.execute(
      'INSERT INTO `调度指令表` (`被调度船舶ID`, `调度时间`, `调度详细说明`) VALUES (?, ?, ?)',
      [ship_id, mysqlDispatchTime, dispatch_description || null]
    );

    res.status(201).json({ dispatch_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建调度指令错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新调度指令（仅管理员）
router.put('/dispatches/:id', adminOnly, async (req, res) => {
  try {
    const { ship_id, dispatch_time, dispatch_description } = req.body;

    const fields: string[] = [];
    const values: any[] = [];

    if (ship_id !== undefined) { fields.push('`被调度船舶ID` = ?'); values.push(ship_id); }
    if (dispatch_time !== undefined) { fields.push('`调度时间` = ?'); values.push(toMySQLDateTime(dispatch_time)); }
    if (dispatch_description !== undefined) { fields.push('`调度详细说明` = ?'); values.push(dispatch_description || null); }

    if (fields.length === 0) {
      return res.status(400).json({ message: '无可更新字段' });
    }

    values.push(req.params.id);
    await pool.execute(
      `UPDATE \`调度指令表\` SET ${fields.join(', ')} WHERE \`调度ID\` = ?`,
      values
    );

    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新调度指令错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除调度指令（仅管理员）
router.delete('/dispatches/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `调度指令表` WHERE `调度ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除调度指令错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
