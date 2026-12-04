const { test, expect } = require('@playwright/test');

test('Fallo controlado 1: salud del API no coincide con lo esperado', async ({ request }) => {
  const response = await request.get('/api/health');
  expect(response.status(), 'fallo intencional para validar el evento de OpenObserve').toBe(503);
});
