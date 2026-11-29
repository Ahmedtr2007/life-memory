/** Service layer: business logic stays out of controllers and routes. */
export function getHealthStatus() {
  return {
    status: 'ok',
    service: 'life-memory-backend',
    time: new Date().toISOString(),
  };
}
