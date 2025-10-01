# 🚀 Instrucciones de Configuración - AI Media Generator

## ⚠️ IMPORTANTE: Configuración de Base de Datos Requerida

Para que la aplicación funcione correctamente (iniciar sesión, generar imágenes, etc.), necesitas configurar la base de datos en Supabase.

## 📋 Pasos para Configurar Supabase

### 1. Accede a tu proyecto Supabase
- Ve a: https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr
- Inicia sesión en tu cuenta de Supabase

### 2. Ejecutar la Migración de Base de Datos (CRÍTICO)
1. **Ve al SQL Editor**:
   - En el dashboard de Supabase, haz clic en "SQL Editor" en el menú lateral
   - O ve directamente a: https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/sql

2. **Ejecuta la migración**:
   - Copia todo el contenido del archivo `supabase/migrations/20250709123113_polished_glade.sql`
   - Pégalo en el SQL Editor
   - Haz clic en "Run" para ejecutar la migración

3. **Verifica que se crearon las tablas**:
   - Ve a "Table Editor" en el menú lateral
   - Deberías ver las siguientes tablas:
     - `profiles` (perfiles de usuario)
     - `generations` (historial de generaciones)
     - `payments` (pagos y créditos)

### 3. Verificar Configuración de Autenticación
1. **Ve a Authentication > Settings**:
   - URL: https://supabase.com/dashboard/project/ugzfwewygszkkdhtquqr/auth/settings
   
2. **Configurar Email Templates (Opcional)**:
   - Puedes personalizar los emails de confirmación si quieres
   - Por defecto, la confirmación por email está deshabilitada en la app

### 4. Configurar Row Level Security (RLS)
- La migración ya configura RLS automáticamente
- Esto asegura que cada usuario solo pueda ver sus propios datos

## 🔧 Configuración de APIs para Generar Imágenes

Para generar imágenes reales (no de demostración), necesitas configurar al menos una API key:

### Opciones de APIs (elige al menos una):

#### 1. Stability AI (Recomendado para mejor calidad)
- Ve a: https://platform.stability.ai/
- Crea una cuenta y obtén tu API key
- Costo: ~$0.04 por imagen
- Calidad: Excelente

#### 2. Replicate (Versátil - imágenes y videos)
- Ve a: https://replicate.com/
- Crea una cuenta y obtén tu token
- Costo: ~$0.01-0.03 por imagen, $0.50+ por video
- Único que soporta videos

#### 3. Hugging Face (Gratis limitado)
- Ve a: https://huggingface.co/
- Crea una cuenta y obtén tu token
- Costo: Gratis con límites
- Bueno para probar

### Configurar las API Keys:
1. Una vez que tengas las API keys, ve a "Settings" en la aplicación
2. Pega las API keys en los campos correspondientes
3. Selecciona tu servicio preferido
4. Haz clic en "Test" para verificar la conexión

## 🚨 Solución de Problemas Comunes

### Error: "No se puede iniciar sesión"
- ✅ Verifica que ejecutaste la migración de base de datos
- ✅ Revisa que las tablas `profiles` existan en Supabase
- ✅ Verifica que RLS esté habilitado

### Error: "No se pueden generar imágenes"
- ✅ Configura al menos una API key en Settings
- ✅ Verifica que tienes créditos suficientes (usuarios nuevos tienen 50 créditos)
- ✅ Prueba la conexión de la API con el botón "Test"

### Error: "Database connection unavailable"
- ✅ Verifica que la URL de Supabase sea correcta
- ✅ Verifica que la API key de Supabase sea correcta
- ✅ Ejecuta la migración de base de datos

## 📝 Archivo .env Actual
Tu archivo `.env` ya está configurado correctamente con:
```
VITE_SUPABASE_URL=https://ugzfwewygszkkdhtquqr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 🎯 Próximos Pasos

1. **PRIMERO**: Ejecuta la migración de base de datos (paso 2 arriba)
2. **SEGUNDO**: Configura al menos una API key para generar imágenes
3. **TERCERO**: Prueba crear una cuenta e iniciar sesión
4. **CUARTO**: Prueba generar una imagen

## 💡 Notas Importantes

- Sin la migración de base de datos, NO funcionará el login ni el registro
- Sin API keys, solo verás imágenes de demostración
- Los usuarios nuevos reciben 50 créditos gratis
- Cada imagen cuesta entre 1-4 créditos dependiendo del servicio

¿Necesitas ayuda con algún paso específico?