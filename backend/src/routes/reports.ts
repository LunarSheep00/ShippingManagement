import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// 所有路由都需要认证
router.use(authMiddleware);

// 获取统计数据
router.get('/stats', async (req, res) => {
  try {
    const [shipsCount]: any = await pool.execute('SELECT COUNT(*) as count FROM `船舶表`');
    const [ordersCount]: any = await pool.execute('SELECT COUNT(*) as count FROM `运输订单表`');
    const [crewsCount]: any = await pool.execute('SELECT COUNT(*) as count FROM `船员表`');
    const [routesCount]: any = await pool.execute('SELECT COUNT(*) as count FROM `航线表`');
    const [activeOrders]: any = await pool.execute(
      'SELECT COUNT(*) as count FROM `运输订单表` WHERE `运输状态` = ?',
      ['运输中']
    );
    const [activeVoyages]: any = await pool.execute(
      'SELECT COUNT(*) as count FROM `航行计划表` WHERE `实际到港时间` IS NULL'
    );

    res.json({
      totalShips: shipsCount[0].count,
      totalOrders: ordersCount[0].count,
      totalCrews: crewsCount[0].count,
      totalRoutes: routesCount[0].count,
      activeOrders: activeOrders[0].count,
      activeVoyages: activeVoyages[0].count
    });
  } catch (error) {
    console.error('获取统计数据错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取船舶状态分布
router.get('/ship-status', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT `船舶状态`, COUNT(*) as count FROM `船舶表` GROUP BY `船舶状态`');
    
    const statusData = (rows as any[]).map(row => ({
      ship_status: row.船舶状态,
      count: row.count
    }));
    
    res.json(statusData);
  } catch (error) {
    console.error('获取船舶状态分布错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取订单状态分布
router.get('/order-status', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT `运输状态`, COUNT(*) as count FROM `运输订单表` GROUP BY `运输状态`'
    );
    
    const statusData = (rows as any[]).map(row => ({
      transport_status: row.运输状态,
      count: row.count
    }));
    
    res.json(statusData);
  } catch (error) {
    console.error('获取订单状态分布错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取即将到期的证书
router.get('/expiring-certificates', async (req, res) => {
  try {
    const [shipCerts] = await pool.execute(`
      SELECT c.\`证书ID\`, c.\`所属船舶ID\`, c.\`证书类型\`, c.\`失效日期\`, s.\`船舶名称\`
      FROM \`船舶证书表\` c
      LEFT JOIN \`船舶表\` s ON c.\`所属船舶ID\` = s.\`船舶ID\`
      WHERE c.\`失效日期\` BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ORDER BY c.\`失效日期\` ASC
      LIMIT 10
    `);

    const [crewCerts] = await pool.execute(`
      SELECT \`船员ID\`, \`船员姓名\`, \`船员证书（名称及编号）\`, \`证书有效期\`
      FROM \`船员表\`
      WHERE \`证书有效期\` BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ORDER BY \`证书有效期\` ASC
      LIMIT 10
    `);

    const shipCertificates = (shipCerts as any[]).map(row => ({
      certificate_id: row.证书ID,
      ship_id: row.所属船舶ID,
      certificate_type: row.证书类型,
      expiry_date: row.失效日期,
      ship_name: row.船舶名称
    }));

    const crewCertificates = (crewCerts as any[]).map(row => ({
      crew_id: row.船员ID,
      crew_name: row.船员姓名,
      certificate_info: row['船员证书（名称及编号）'],
      certificate_expiry: row.证书有效期
    }));

    res.json({
      shipCertificates,
      crewCertificates
    });
  } catch (error) {
    console.error('获取即将到期证书错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取可用年份列表
router.get('/available-years', async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT DISTINCT YEAR(\`订单创建日期\`) as year
      FROM \`运输订单表\`
      WHERE \`订单创建日期\` IS NOT NULL
      ORDER BY year DESC
    `);

    const years = (rows as any[]).map(row => row.year);
    res.json(years);
  } catch (error) {
    console.error('获取可用年份错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取月度订单趋势（支持年份参数）
router.get('/order-trend', async (req, res) => {
  try {
    const year = req.query.year ? parseInt(req.query.year as string) : new Date().getFullYear();
    
    const [rows] = await pool.execute(`
      SELECT 
        MONTH(\`订单创建日期\`) as month,
        COUNT(*) as count
      FROM \`运输订单表\`
      WHERE YEAR(\`订单创建日期\`) = ?
      GROUP BY MONTH(\`订单创建日期\`)
      ORDER BY month ASC
    `, [year]);

    // 初始化12个月的数据
    const monthData = Array(12).fill(0);
    (rows as any[]).forEach(row => {
      if (row.month >= 1 && row.month <= 12) {
        monthData[row.month - 1] = row.count;
      }
    });

    res.json(monthData);
  } catch (error) {
    console.error('获取月度订单趋势错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取月度运营数据（订单数量和运费金额，支持年份参数）
router.get('/monthly-operation', async (req, res) => {
  try {
    const year = req.query.year ? parseInt(req.query.year as string) : new Date().getFullYear();
    
    const [rows] = await pool.execute(`
      SELECT 
        MONTH(\`订单创建日期\`) as month,
        COUNT(*) as order_count,
        COALESCE(SUM(\`运费金额\`), 0) as total_amount
      FROM \`运输订单表\`
      WHERE YEAR(\`订单创建日期\`) = ?
      GROUP BY MONTH(\`订单创建日期\`)
      ORDER BY month ASC
    `, [year]);

    // 初始化12个月的数据
    const orderData = Array(12).fill(0);
    const amountData = Array(12).fill(0);
    
    (rows as any[]).forEach(row => {
      if (row.month >= 1 && row.month <= 12) {
        orderData[row.month - 1] = row.order_count;
        amountData[row.month - 1] = parseFloat(row.total_amount || 0) / 10000; // 转换为万元
      }
    });

    res.json({
      orders: orderData,
      amount: amountData
    });
  } catch (error) {
    console.error('获取月度运营数据错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取港口运输量统计（基于运输订单的运费金额）
router.get('/port-volume', async (req, res) => {
  try {
    // 统计各港口作为起点或终点的运输订单总金额
    const [rows] = await pool.execute(`
      SELECT 
        p.\`港口ID\`,
        p.\`港口中文名\`,
        COUNT(DISTINCT o.\`运输订单ID\`) as order_count,
        COALESCE(SUM(o.\`运费金额\`), 0) as total_amount
      FROM \`港口表\` p
      INNER JOIN \`航线表\` r ON (p.\`港口ID\` = r.\`起点港口ID\` OR p.\`港口ID\` = r.\`终点港口ID\`)
      INNER JOIN \`航行计划表\` v ON r.\`航线ID\` = v.\`计划航线ID\`
      INNER JOIN \`运输订单表\` o ON v.\`计划船舶ID\` = o.\`承运船舶ID\`
        AND DATE(o.\`订单创建日期\`) BETWEEN DATE_SUB(v.\`计划出发时间\`, INTERVAL 30 DAY) 
        AND DATE_ADD(v.\`计划到达时间\`, INTERVAL 30 DAY)
      GROUP BY p.\`港口ID\`, p.\`港口中文名\`
      HAVING order_count > 0
      ORDER BY total_amount DESC
      LIMIT 10
    `);

    const portData = (rows as any[]).map(row => ({
      port_id: row.港口ID,
      port_name_cn: row.港口中文名,
      order_count: row.order_count,
      total_amount: parseFloat(row.total_amount || 0)
    }));

    res.json(portData);
  } catch (error) {
    console.error('获取港口运输量统计错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 船员职位分布
router.get('/crew-position', async (_req, res) => {
  try {
    const [rows] = await pool.execute('SELECT `船员职位`, COUNT(*) as count FROM `船员表` GROUP BY `船员职位`');
    const data = (rows as any[]).map(row => ({ crew_position: row.船员职位, count: row.count }));
    res.json(data);
  } catch (error) {
    console.error('获取船员职位分布错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
