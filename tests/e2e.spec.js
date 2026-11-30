const { test, expect } = require('@playwright/test');

test.describe('Suite de Pruebas Integrales CRUD (RF-01)', () => {
  
  test('Frontend: Titulo e Interfaz Cargar Correctamente', async ({ page }) => {
    await page.goto('http://localhost:3000');
    await expect(page.locator('h1')).toHaveText('Sistema de Gestión CI/CD');
    await expect(page.locator('h2')).toHaveText('Administración de Usuarios');
  });

  test('Backend: Endpoint Healthcheck responde 200', async ({ request }) => {
    const res = await request.get('http://localhost:3000/api/health');
    expect(res.status()).toBe(200);
  });

  test('Backend: Flujo CRUD Completo en API', async ({ request }) => {
    // GET (Read)
    const listRes = await request.get('http://localhost:3000/api/usuarios');
    expect(listRes.status()).toBe(200);

    // POST (Create)
    const createRes = await request.post('http://localhost:3000/api/usuarios', {
      data: { nombre: 'Carlos Gomez', email: 'carlos@example.com' }
    });
    expect(createRes.status()).toBe(201);
    const user = await createRes.json();

    // PUT (Update)
    const updateRes = await request.put(`http://localhost:3000/api/usuarios/${user.id}`, {
      data: { nombre: 'Carlos Actualizado', email: 'carlos_new@example.com' }
    });
    expect(updateRes.status()).toBe(200);

    // DELETE (Delete)
    const deleteRes = await request.delete(`http://localhost:3000/api/usuarios/${user.id}`);
    expect(deleteRes.status()).toBe(200);
  });
});