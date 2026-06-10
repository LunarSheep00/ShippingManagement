import { Router } from 'express';
import pool from '../config/database';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// ── Shared SQL fragment for voyage JOIN ──────────────────────────────────────
const VOYAGE_SELECT = `
  SELECT
    vp.\`航行计划ID\`,
    vp.\`计划出发时间\`,
    vp.\`计划到达时间\`,
    vp.\`实际到港时间\`,
    s.\`船舶ID\`,
    s.\`船舶名称\`,
    s.\`IMO编号\`,
    s.\`船舶状态\`,
    r.\`航线ID\`,
    r.\`航迹坐标\`                                AS track_coords_raw,
    sp.\`港口ID\`                              AS start_port_id,
    sp.\`港口中文名\`                          AS start_port_name,
    sp.\`港口五字码\`                          AS start_port_code,
    CAST(sp.\`纬度\` AS DECIMAL(10,6))        AS start_lat,
    CAST(sp.\`经度\` AS DECIMAL(10,6))        AS start_lng,
    ep.\`港口ID\`                              AS end_port_id,
    ep.\`港口中文名\`                          AS end_port_name,
    ep.\`港口五字码\`                          AS end_port_code,
    CAST(ep.\`纬度\` AS DECIMAL(10,6))        AS end_lat,
    CAST(ep.\`经度\` AS DECIMAL(10,6))        AS end_lng
  FROM \`航行计划表\` vp
  INNER JOIN \`船舶表\`  s  ON vp.\`计划船舶ID\` = s.\`船舶ID\`
  INNER JOIN \`航线表\`  r  ON vp.\`计划航线ID\` = r.\`航线ID\`
  INNER JOIN \`港口表\`  sp ON r.\`起点港口ID\`  = sp.\`港口ID\`
  INNER JOIN \`港口表\`  ep ON r.\`终点港口ID\`  = ep.\`港口ID\`
`;

const VALID_COORDS = `
  sp.\`纬度\` IS NOT NULL AND sp.\`经度\` IS NOT NULL AND sp.\`纬度\` != '' AND sp.\`经度\` != ''
  AND ep.\`纬度\` IS NOT NULL AND ep.\`经度\` IS NOT NULL AND ep.\`纬度\` != '' AND ep.\`经度\` != ''
`;

function rowToVoyage(r: any) {
  return {
    voyage_plan_id:    r.航行计划ID,
    ship_id:           r.船舶ID,
    ship_name:         r.船舶名称,
    ship_status:       r.船舶状态,
    imo_number:        String(r.IMO编号),
    route_id:          r.航线ID,
    start_port: {
      port_id:      r.start_port_id,
      port_name_cn: r.start_port_name,
      port_code:    r.start_port_code || null,
      latitude:     parseFloat(r.start_lat),
      longitude:    parseFloat(r.start_lng),
    },
    end_port: {
      port_id:      r.end_port_id,
      port_name_cn: r.end_port_name,
      port_code:    r.end_port_code || null,
      latitude:     parseFloat(r.end_lat),
      longitude:    parseFloat(r.end_lng),
    },
    planned_departure: r.计划出发时间,
    planned_arrival:   r.计划到达时间,
    actual_arrival:    r.实际到港时间 || null,
    track_coords: (() => {
      const raw = r.track_coords_raw;
      if (raw == null) return null;
      if (typeof raw !== 'string') return raw;
      try { return JSON.parse(raw); } catch { return null; }
    })(),
  };
}

// ── GET /api/tracks/overview ─────────────────────────────────────────────────
router.get('/overview', async (_req, res) => {
  try {
    const [portRows] = await pool.execute(`
      SELECT
        \`港口ID\`, \`港口五字码\`, \`港口中文名\`,
        CAST(\`纬度\` AS DECIMAL(10,6)) AS latitude,
        CAST(\`经度\` AS DECIMAL(10,6)) AS longitude,
        \`港口类型\`
      FROM \`港口表\`
      WHERE \`纬度\` IS NOT NULL AND \`经度\` IS NOT NULL
        AND \`纬度\` != '' AND \`经度\` != ''
      ORDER BY \`港口中文名\`
    `);

    const ports = (portRows as any[]).map(r => ({
      port_id:      r.港口ID,
      port_code:    r.港口五字码 || null,
      port_name_cn: r.港口中文名,
      latitude:     parseFloat(r.latitude),
      longitude:    parseFloat(r.longitude),
      port_type:    r.港口类型 ?? null,
    }));

    const [voyageRows] = await pool.execute(
      `${VOYAGE_SELECT} WHERE ${VALID_COORDS} ORDER BY vp.\`计划出发时间\` DESC`
    );

    res.json({ ports, voyages: (voyageRows as any[]).map(rowToVoyage) });
  } catch (error) {
    console.error('轨迹总览错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ── POST /api/tracks/filter ──────────────────────────────────────────────────
router.post('/filter', async (req, res) => {
  try {
    const { ship_name, ship_status, start_port_id, end_port_id, time_from, time_to } = req.body;

    const conditions: string[] = [VALID_COORDS];
    const params: any[] = [];

    if (ship_name)     { conditions.push('s.`船舶名称` LIKE ?');          params.push(`%${ship_name}%`); }
    if (ship_status)   { conditions.push('s.`船舶状态` = ?');             params.push(ship_status); }
    if (start_port_id) { conditions.push('r.`起点港口ID` = ?');           params.push(start_port_id); }
    if (end_port_id)   { conditions.push('r.`终点港口ID` = ?');           params.push(end_port_id); }
    if (time_from)     { conditions.push('vp.`计划出发时间` >= ?');       params.push(time_from); }
    if (time_to)       { conditions.push('vp.`计划到达时间` <= ?');       params.push(time_to); }

    const where = conditions.map(c => `(${c})`).join(' AND ');
    const [rows] = await pool.execute(
      `${VOYAGE_SELECT} WHERE ${where} ORDER BY vp.\`计划出发时间\` DESC`,
      params
    );

    res.json((rows as any[]).map(rowToVoyage));
  } catch (error) {
    console.error('轨迹筛选错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// ── GET /api/tracks/ship/:shipId/detail?voyageId=:voyageId ───────────────────
router.get('/ship/:shipId/detail', async (req, res) => {
  try {
    const shipId   = parseInt(req.params.shipId);
    const voyageId = parseInt(req.query.voyageId as string);
    if (isNaN(shipId) || isNaN(voyageId)) {
      return res.status(400).json({ message: '参数错误' });
    }

    // Ship + voyage
    const [vRows] = await pool.execute(`
      SELECT
        s.\`船舶ID\`, s.\`船舶名称\`, s.\`IMO编号\`, s.\`船舶类型\`,
        s.\`总吨位\`, s.\`船舶长度\`, s.\`船舶宽度\`, s.\`建造年份\`,
        s.\`船旗国\`, s.\`船舶状态\`,
        vp.\`航行计划ID\`, vp.\`计划出发时间\`, vp.\`计划到达时间\`, vp.\`实际到港时间\`,
        r.\`航线ID\`,
        r.\`航迹坐标\`                           AS track_coords_raw,
        sp.\`港口ID\` AS start_port_id, sp.\`港口中文名\` AS start_port_name,
        sp.\`港口五字码\` AS start_port_code,
        CAST(sp.\`纬度\` AS DECIMAL(10,6)) AS start_lat,
        CAST(sp.\`经度\` AS DECIMAL(10,6)) AS start_lng,
        ep.\`港口ID\` AS end_port_id, ep.\`港口中文名\` AS end_port_name,
        ep.\`港口五字码\` AS end_port_code,
        CAST(ep.\`纬度\` AS DECIMAL(10,6)) AS end_lat,
        CAST(ep.\`经度\` AS DECIMAL(10,6)) AS end_lng
      FROM \`航行计划表\` vp
      INNER JOIN \`船舶表\`  s  ON vp.\`计划船舶ID\` = s.\`船舶ID\`
      INNER JOIN \`航线表\`  r  ON vp.\`计划航线ID\` = r.\`航线ID\`
      INNER JOIN \`港口表\`  sp ON r.\`起点港口ID\`  = sp.\`港口ID\`
      INNER JOIN \`港口表\`  ep ON r.\`终点港口ID\`  = ep.\`港口ID\`
      WHERE vp.\`航行计划ID\` = ? AND s.\`船舶ID\` = ?
    `, [voyageId, shipId]);

    if ((vRows as any[]).length === 0) {
      return res.status(404).json({ message: '未找到数据' });
    }
    const v = (vRows as any[])[0];

    const ship = {
      ship_id:       v.船舶ID,
      ship_name:     v.船舶名称,
      imo_number:    String(v.IMO编号),
      ship_type:     v.船舶类型,
      gross_tonnage: v.总吨位    ? parseFloat(v.总吨位)    : null,
      ship_length:   v.船舶长度  ? parseFloat(v.船舶长度)  : null,
      ship_width:    v.船舶宽度  ? parseFloat(v.船舶宽度)  : null,
      build_year:    v.建造年份,
      flag_country:  v.船旗国,
      ship_status:   v.船舶状态,
    };
    const voyage = rowToVoyage(v);

    // Orders + cargos
    const [oRows] = await pool.execute(`
      SELECT
        o.\`运输订单ID\`, o.\`发货人\`, o.\`收货人\`,
        o.\`运费金额\`, o.\`运输状态\`, o.\`货物跟踪信息\`,
        c.\`货物ID\`, c.\`货物名称\`, c.\`货物类型\`,
        c.\`货物重量\`, c.\`货物体积\`
      FROM \`运输订单表\` o
      LEFT JOIN \`订单货物关联表\` rel ON o.\`运输订单ID\` = rel.\`所属运输订单ID\`
      LEFT JOIN \`货物表\` c ON rel.\`所属货物ID\` = c.\`货物ID\`
      WHERE o.\`承运船舶ID\` = ?
      ORDER BY o.\`运输订单ID\`
    `, [shipId]);

    const orderMap = new Map<number, any>();
    for (const row of (oRows as any[])) {
      if (!orderMap.has(row.运输订单ID)) {
        orderMap.set(row.运输订单ID, {
          order_id:         row.运输订单ID,
          shipper:          row.发货人,
          consignee:        row.收货人,
          freight_amount:   row.运费金额 ? parseFloat(row.运费金额) : null,
          transport_status: row.运输状态,
          cargos:           [],
        });
      }
      if (row.货物ID) {
        orderMap.get(row.运输订单ID).cargos.push({
          cargo_id:     row.货物ID,
          cargo_name:   row.货物名称,
          cargo_type:   row.货物类型,
          cargo_weight: row.货物重量 ? parseFloat(row.货物重量) : null,
          cargo_volume: row.货物体积 ? parseFloat(row.货物体积) : null,
        });
      }
    }

    // Crew on duty
    const [cRows] = await pool.execute(`
      SELECT sch.\`排班ID\`, c.\`船员姓名\`, c.\`船员职位\`, sch.\`班次类型\`
      FROM \`船员排班表\` sch
      INNER JOIN \`船员表\` c ON sch.\`所属船员ID\` = c.\`船员ID\`
      WHERE sch.\`所属船舶ID\` = ?
      ORDER BY sch.\`排班日期\` DESC
      LIMIT 10
    `, [shipId]);

    res.json({
      ship,
      voyage,
      orders: Array.from(orderMap.values()),
      crew_on_duty: (cRows as any[]).map(r => ({
        schedule_id:   r.排班ID,
        crew_name:     r.船员姓名,
        crew_position: r.船员职位,
        shift_type:    r.班次类型,
      })),
    });
  } catch (error) {
    console.error('船舶详情错误:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
