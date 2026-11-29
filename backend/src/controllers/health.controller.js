import { getHealthStatus } from '../services/health.service.js';

export function health(_req, res) {
  res.status(200).json(getHealthStatus());
}
