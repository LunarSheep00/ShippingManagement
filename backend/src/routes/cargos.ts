import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware, adminOnly } from '../middleware/auth';
import { toMySQLDateTime } from '../utils/dateFormat';

const router = Router();

// 所有路由都需要认证
router.use(authMiddleware);

// ==================== 货物管理 ====================

// 获取所有货物
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `货物表` ORDER BY `货物ID` DESC');
    
    const cargos = (rows as any[]).map(row => ({
      cargo_id: row.货物ID,
      cargo_name: row.货物名称,
      cargo_type: row.货物类型,
      cargo_weight: row.货物重量,
      cargo_volume: row.货物体积
    }));
    
    res.json(cargos);
  } catch (error) {
    console.error('获取货物列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建货物（仅管理员）
router.post('/', adminOnly, async (req, res) => {
  try {
    const { cargo_name, cargo_type, cargo_weight, cargo_volume } = req.body;

    const [result]: any = await pool.execute(
      'INSERT INTO `货物表` (`货物名称`, `货物类型`, `货物重量`, `货物体积`) VALUES (?, ?, ?, ?)',
      [cargo_name, cargo_type, cargo_weight || null, cargo_volume || null]
    );

    res.status(201).json({ cargo_id: result.insertId, message: '创建成功' });
  } catch (error) {
    console.error('创建货物错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新货物（仅管理员）
router.put('/:id', adminOnly, async (req, res) => {
  try {
    const { cargo_id, created_at, ...updateData } = req.body;

    const fieldMap: any = {
      cargo_name: '货物名称',
      cargo_type: '货物类型',
      cargo_weight: '货物重量',
      cargo_volume: '货物体积'
    };

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await pool.execute(`UPDATE \`货物表\` SET ${fields} WHERE \`货物ID\` = ?`, values);
    }
    
    res.json({ message: '更新成功' });
  } catch (error) {
    console.error('更新货物错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除货物（仅管理员）
router.delete('/:id', adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM `货物表` WHERE `货物ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除货物错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ==================== 运输订单管理 ====================

// 获取所有运输订单
router.get('/orders', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM `运输订单表` ORDER BY `订单创建日期` DESC');
    
    const orders = (rows as any[]).map(row => ({
      order_id: row.运输订单ID,
      ship_id: row.承运船舶ID,
      order_date: row.订单创建日期,
      shipper: row.发货人,
      consignee: row.收货人,
      freight_amount: row.运费金额,
      transport_status: row.运输状态,
      tracking_info: row.货物跟踪信息
    }));
    
    res.json(orders);
  } catch (error) {
    console.error('获取订单列表错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建运输订单（仅管理员）
router.post('/orders', adminOnly, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { ship_id, order_date, shipper, consignee, freight_amount, transport_status, tracking_info, cargo_ids } = req.body;

    // 开始事务
    await connection.beginTransaction();

    // 转换日期格式为MySQL DATETIME格式
    const mysqlOrderDate = toMySQLDateTime(order_date);

    // 插入订单
    const [result]: any = await connection.execute(
      `INSERT INTO \`运输订单表\` (\`承运船舶ID\`, \`订单创建日期\`, \`发货人\`, \`收货人\`, \`运费金额\`, \`运输状态\`, \`货物跟踪信息\`)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [ship_id, mysqlOrderDate, shipper, consignee, freight_amount || null, transport_status, tracking_info || null]
    );

    const orderId = result.insertId;

    // 如果有货物ID，插入订单-货物关联
    if (cargo_ids && Array.isArray(cargo_ids) && cargo_ids.length > 0) {
      for (const cargoId of cargo_ids) {
        await connection.execute(
          `INSERT INTO \`订单货物关联表\` (\`所属运输订单ID\`, \`所属货物ID\`) VALUES (?, ?)`,
          [orderId, cargoId]
        );
      }
    }

    // 提交事务
    await connection.commit();

    res.status(201).json({ order_id: orderId, message: '创建成功' });
  } catch (error) {
    // 回滚事务
    await connection.rollback();
    console.error('创建订单错误:', error);
    res.status(500).json({ message: '服务器错误', error: (error as Error).message });
  } finally {
    connection.release();
  }
});

// 更新运输订单（仅管理员）
router.put('/orders/:id', adminOnly, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { order_id, created_at, cargo_ids, ...updateData } = req.body;

    const fieldMap: any = {
      ship_id: '承运船舶ID',
      order_date: '订单创建日期',
      shipper: '发货人',
      consignee: '收货人',
      freight_amount: '运费金额',
      transport_status: '运输状态',
      tracking_info: '货物跟踪信息'
    };

    await connection.beginTransaction();

    // 转换日期格式
    if (updateData.order_date) {
      updateData.order_date = toMySQLDateTime(updateData.order_date);
    }

    const fields = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => `\`${fieldMap[key]}\` = ?`).join(', ');
    const values = Object.keys(updateData)
      .filter(key => fieldMap[key])
      .map(key => updateData[key]);
    values.push(req.params.id);

    if (fields) {
      await connection.execute(`UPDATE \`运输订单表\` SET ${fields} WHERE \`运输订单ID\` = ?`, values);
    }

    // 更新订单-货物关联（如果传递了 cargo_ids，则覆盖原有关联；允许为空以清空关联）
    if (cargo_ids !== undefined) {
      await connection.execute('DELETE FROM `订单货物关联表` WHERE `所属运输订单ID` = ?', [req.params.id]);
      if (Array.isArray(cargo_ids)) {
        for (const cargoId of cargo_ids) {
          await connection.execute(
            'INSERT INTO `订单货物关联表` (`所属运输订单ID`, `所属货物ID`) VALUES (?, ?)',
            [req.params.id, cargoId]
          );
        }
      }
    }

    await connection.commit();
    res.json({ message: '更新成功' });
  } catch (error) {
    await connection.rollback();
    console.error('更新订单错误:', error);
    res.status(500).json({ message: '服务器错误' });
  } finally {
    connection.release();
  }
});

// 删除运输订单（仅管理员）
router.delete('/orders/:id', adminOnly, async (req, res) => {
  try {
    // 先删除关联的货物（由于外键级联，会自动删除）
    await pool.execute('DELETE FROM `运输订单表` WHERE `运输订单ID` = ?', [req.params.id]);
    res.json({ message: '删除成功' });
  } catch (error) {
    console.error('删除订单错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取订单详情（包括关联的货物）
router.get('/orders/:id', async (req, res) => {
  try {
    // 获取订单基本信息
    const [orderRows]: any = await pool.execute(
      'SELECT * FROM `运输订单表` WHERE `运输订单ID` = ?',
      [req.params.id]
    );

    if (orderRows.length === 0) {
      return res.status(404).json({ message: '订单不存在' });
    }

    const orderRow = orderRows[0];
    const order = {
      order_id: orderRow.运输订单ID,
      ship_id: orderRow.承运船舶ID,
      order_date: orderRow.订单创建日期,
      shipper: orderRow.发货人,
      consignee: orderRow.收货人,
      freight_amount: orderRow.运费金额,
      transport_status: orderRow.运输状态,
      tracking_info: orderRow.货物跟踪信息
    };

    // 获取关联的货物
    const [cargoRows]: any = await pool.execute(
      `SELECT c.* FROM \`货物表\` c
       INNER JOIN \`订单货物关联表\` r ON c.\`货物ID\` = r.\`所属货物ID\`
       WHERE r.\`所属运输订单ID\` = ?`,
      [req.params.id]
    );

    const cargos = cargoRows.map((row: any) => ({
      cargo_id: row.货物ID,
      cargo_name: row.货物名称,
      cargo_type: row.货物类型,
      cargo_weight: row.货物重量,
      cargo_volume: row.货物体积
    }));

    res.json({ order, cargos });
  } catch (error) {
    console.error('获取订单详情错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
