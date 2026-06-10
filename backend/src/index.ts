import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// 导入路由
import authRoutes from './routes/auth';
import shipRoutes from './routes/ships';
import cargoRoutes from './routes/cargos';
import crewRoutes from './routes/crews';
import routeRoutes from './routes/route';
import reportRoutes from './routes/reports';
import trackRoutes from './routes/tracks';

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件 - CORS 配置（开发环境允许多个端口）
app.use(cors({
  origin: function(origin, callback) {
    // 允许的源列表
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:3000',
      'http://172.20.96.1:5173'
    ];
    
    // 如果没有 origin（比如 Postman）或者在允许列表中，则允许
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 日志中间件
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// 健康检查
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok', 
    message: '航运管理系统后端服务运行正常',
    timestamp: new Date().toISOString()
  });
});

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/ships', shipRoutes);
app.use('/api/cargos', cargoRoutes);
app.use('/api/crews', crewRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/tracks', trackRoutes);

// 404 处理
app.use((_req, res) => {
  res.status(404).json({ message: '接口不存在' });
});

// 错误处理中间件
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('服务器错误:', err);
  res.status(500).json({ 
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log(`航运管理系统后端服务已启动`);
  console.log(`服务地址: http://localhost:${PORT}`);
  console.log(`环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`数据库: MySQL (${process.env.DB_NAME || 'shipping'})`);
  console.log('='.repeat(50));
});

export default app;
