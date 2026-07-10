# Strava Nutrition Coach

App personal que conecta tu **Strava** y genera un **plan de nutrición** según tus entrenamientos (cardio + gym), con alertas tipo coach.

## Qué hace

- Conecta tu cuenta Strava (OAuth oficial)
- Lee tus actividades de los últimos 7 días
- Calcula carga de entrenamiento y gasto estimado
- Genera macros, comidas sugeridas y alertas (con Gemini AI o reglas locales)
- Interfaz optimizada para **móvil**

## Configuración (una sola vez)

### 1. Crear app en Strava

1. Ve a [strava.com/settings/api](https://www.strava.com/settings/api)
2. Crea una aplicación:
   - **Application Name:** Nutrition Coach (o el nombre que quieras)
   - **Category:** Training
   - **Authorization Callback Domain:** tu dominio público (ej. `localhost` para pruebas locales, o tu URL de deploy)
3. Copia el **Client ID** y **Client Secret**

### 2. Variables de entorno

```bash
cd strava-nutrition
cp .env.example .env
```

Edita `.env`:

```env
STRAVA_CLIENT_ID=tu_client_id
STRAVA_CLIENT_SECRET=tu_client_secret
APP_URL=http://localhost:5173
GEMINI_API_KEY=tu_key_opcional
```

> `APP_URL` debe coincidir exactamente con la URL donde abres la app (incluye puerto). Strava redirige ahí después de autorizar.

### 3. Instalar y ejecutar

```bash
npm install
npm run dev
```

Abre en el celular (misma red WiFi): `http://TU_IP:5173`

Para producción:

```bash
npm run build
npm start
```

## Uso desde el celular

1. Abre la URL de la app en el navegador
2. Toca **Conectar con Strava**
3. Inicia sesión en Strava y autoriza
4. Completa tu perfil (peso, objetivo, días de gym)
5. Revisa tu plan en las pestañas **Nutrición** y **Alertas**

## Alertas

Las alertas se generan al cargar/actualizar el plan nutricional. Incluyen recomendaciones post-entreno, hidratación y avisos si tu carga de entrenamiento es alta.

> Para alertas push automáticas (como en otras apps), haría falta desplegar la app y configurar notificaciones. Esta versión muestra alertas dentro de la app.

## Privacidad

- Solo leemos actividades (scope `activity:read_all`)
- Los tokens se guardan localmente en SQLite del servidor
- No publicamos nada en Strava

## Nota médica

Esta app ofrece orientación general. No sustituye consejo de un nutricionista o médico deportivo.
