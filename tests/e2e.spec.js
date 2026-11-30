const { test, expect } = require('@playwright/test');

test.describe('Suite de Pruebas Integrales CRUD ULTRAPRO', () => {
  
  test('Frontend: Titulo principal presente', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('CRUD ULTRAPRO');
  });

  test('Backend: Endpoint Healthcheck responde 200', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
  });

  test('Backend: Flujo CRUD Completo en API', async ({ request }) => {
    // READ
    const listRes = await request.get('/api/usuarios');
    expect(listRes.status()).toBe(200);

    // CREATE
    const createRes = await request.post('/api/usuarios', {
      data: { nombre: 'Carlos Gomez', email: 'carlos@example.com' }
    });
    expect(createRes.status()).toBe(201);
    const user = await createRes.json();

    // UPDATE
    const updateRes = await request.put(`/api/usuarios/${user.id}`, {
      data: { nombre: 'Carlos Actualizado', email: 'carlos_new@example.com' }
    });
    expect(updateRes.status()).toBe(200);

    // DELETE
    const deleteRes = await request.delete(`/api/usuarios/${user.id}`);
    expect(deleteRes.status()).toBe(200);
  });
});