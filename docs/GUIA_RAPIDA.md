# Guía rápida para ejecutar RutaRikuy en otra PC

Repositorio: https://github.com/aldoyanasupoequivel-ux/RutaRikuy

> Los comandos están escritos para **Windows PowerShell**. Al final se indican las diferencias para macOS/Linux.

## 1. Requisitos

- Node.js 22.12 o superior.
- npm 11 o superior.
- Docker Desktop.
- Git.
- Expo Go instalado en el teléfono Android.
- Teléfono y PC en la misma red Wi-Fi o hotspot.

## 2. Clonar e instalar

```powershell
git clone https://github.com/aldoyanasupoequivel-ux/RutaRikuy.git
cd RutaRikuy
npm install
```

También puedes usar `npm ci`, pero `npm install` es más tolerante.

## 3. Crear archivos de entorno

```powershell
Copy-Item .env.example .env -Force
Copy-Item apps/api/.env.example apps/api/.env -Force
Copy-Item apps/mobile/.env.example apps/mobile/.env -Force
```

Los `.env` no se suben al repositorio. Si los valores por defecto no cambian, la app funciona igual.

## 4. Base de datos con Docker

```powershell
npm run db:up
docker compose ps
```

Espera a que el contenedor aparezca como `healthy`. La base usa el puerto **5433** para no chocar con un PostgreSQL local.

Crear tablas y cargar datos DEMO:

```powershell
npm run db:setup
```

Salida esperada:

```
Administrador: admin / admin123
Conductores: conductor1 / conductor123, conductor2 / conductor123
```

## 5. Iniciar la API

En una terminal:

```powershell
npm run dev:api
```

Probar desde la PC:

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
```

## 6. Iniciar la app Android

En otra terminal:

```powershell
npm run dev:mobile
```

Abre el código QR con Expo Go.

### Configurar la IP

La app intenta detectar automáticamente la IP de la laptop. Si no lo hace:

1. Obtén la IPv4 de la PC:

```powershell
ipconfig
```

Busca la dirección IPv4 de tu red, por ejemplo `192.168.1.20`.

2. En la app, toca el ícono de **servidor** en la pantalla de inicio.
3. Escribe:

```text
http://192.168.1.20:3000
```

4. Toca **Probar conexión** y luego **Guardar**.

- Emulador Android: `http://10.0.2.2:3000`
- Teléfono físico: `http://IP-DE-TU-LAPTOP:3000`

## 7. Si el teléfono no conecta

Verifica desde el navegador del teléfono:

```text
http://IP-DE-TU-LAPTOP:3000/api/v1/health
```

Si no responde:

- Confirma que la API esté encendida.
- Confirma que ambos dispositivos estén en la misma red.
- Permite Node.js en el firewall de Windows para redes privadas.

Puedes crear la regla de firewall como administrador:

```powershell
New-NetFirewallRule -DisplayName "RutaRikuy API 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

## 8. Credenciales de demostración

| Rol           | Usuario      | Contraseña     |
| ------------- | ------------ | -------------- |
| Administrador | `admin`      | `admin123`     |
| Conductor     | `conductor1` | `conductor123` |
| Conductor     | `conductor2` | `conductor123` |

## 9. Comandos Docker útiles

```powershell
docker compose ps
docker compose logs -f db
docker compose exec db psql -U rutarikuy -d rutarikuy
docker compose stop db
docker compose down
```

Reiniciar desde cero **borrando los datos**:

```powershell
docker compose down -v
npm run db:up
npm run db:setup
```

## 10. Cambiar el puerto de PostgreSQL

Si el puerto `5433` está ocupado:

1. Edita `.env` en la raíz:

```text
POSTGRES_PORT=5434
```

2. Edita `apps/api/.env` y cambia el puerto de `DATABASE_URL` al mismo valor:

```text
DATABASE_URL=postgresql://rutarikuy:rutarikuy_dev_only@localhost:5434/rutarikuy
```

3. Reinicia:

```powershell
docker compose down
npm run db:up
npm run db:setup
npm run dev:api
```

## 11. Notas

- Solo PostgreSQL corre en Docker. La API y Expo se ejecutan en la PC.
- El GPS del conductor funciona con la app abierta y la pantalla encendida.
- Si cambiaste el bundle y Expo Go muestra algo viejo:

```powershell
cd apps/mobile
npx expo start -c
```

- Si usas macOS/Linux, reemplaza `Copy-Item` por `cp` e `ipconfig` por `ip addr` o `ifconfig`.
