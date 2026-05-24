import { Express } from 'express';
import authRouter from './auth.routes';
import patientsRouter from './patients.routes';
import appointmentsRouter from './appointments.routes';
import medicalHistoryRouter from './medical-history.routes';
import medicationsRouter from './medications.routes';
import telemedicineRouter from './telemedicine.routes';
import assistantRouter from './assistant.routes';

export function mountRoutes(app: Express): void {
  const API_PREFIX = '/api/v1';

  app.use(`${API_PREFIX}/auth`, authRouter);
  app.use(`${API_PREFIX}/patients`, patientsRouter);
  app.use(`${API_PREFIX}/appointments`, appointmentsRouter);
  app.use(`${API_PREFIX}/medical-history`, medicalHistoryRouter);
  app.use(`${API_PREFIX}/medications`, medicationsRouter);
  app.use(`${API_PREFIX}/telemedicine`, telemedicineRouter);
  app.use(`${API_PREFIX}/assistant`, assistantRouter);

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'health-monitor-backend',
    });
  });
}
