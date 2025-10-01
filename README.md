# 🎨 AI Media Generator - CivitAI Integration

Una aplicación completa para generar imágenes y videos con IA, integrada con CivitAI para acceso a miles de modelos de la comunidad.

## 🚀 Características

- **🎨 Generación de Imágenes**: Crea imágenes fotorrealistas y artísticas
- **🎬 Generación de Videos**: Produce videos cortos con IA (requiere Replicate)
- **📚 Navegador de Modelos**: Explora y descarga modelos de CivitAI
- **⚙️ Gestión de Modelos**: Administra tus modelos instalados
- **🌐 Múltiples Servicios**: Soporte para Stability AI, Replicate y Hugging Face
- **🌙 Tema Oscuro/Claro**: Interfaz adaptable
- **🌍 Multiidioma**: Español, Inglés, Francés, Alemán

## 📋 Requisitos Previos

Para usar la aplicación completamente, necesitas al menos una API key de:

### 🔑 Servicios de IA Soportados

| Servicio | Función | Costo Aprox. | Calidad | Registro |
|----------|---------|--------------|---------|----------|
| **Stability AI** | Imágenes | $0.04/imagen | ⭐⭐⭐⭐⭐ | [platform.stability.ai](https://platform.stability.ai/) |
| **Replicate** | Imágenes + Videos | $0.01-0.03/imagen, $0.50+/video | ⭐⭐⭐⭐ | [replicate.com](https://replicate.com/) |
| **Hugging Face** | Imágenes | Gratis limitado | ⭐⭐⭐ | [huggingface.co](https://huggingface.co/) |
| **CivitAI** | Modelos (Opcional) | Gratis | - | [civitai.com](https://civitai.com/) |

## 🛠️ Instalación y Configuración

### 1. Clonar e Instalar
```bash
# Instalar dependencias del frontend y backend
npm run setup

# Ejecutar frontend y backend simultáneamente
npm run dev:full

# O ejecutar por separado:
# Frontend (puerto 5173)
npm run dev

# Backend (puerto 3001) - en otra terminal
npm run server:dev
```

### 2. Configurar API Keys

1. **Ve a Configuración** en la aplicación
2. **Sigue la guía integrada** para obtener API keys
3. **Configura al menos un servicio** para generar contenido real
4. **Prueba la conexión** usando los botones "Test"

### 3. Obtener API Keys

#### Stability AI (Recomendado para imágenes)
1. Ve a [platform.stability.ai](https://platform.stability.ai/)
2. Crea una cuenta y navega a "API Keys"
3. Genera una nueva key (empieza con `sk-`)
4. Copia y pega en la configuración

#### Replicate (Para videos)
1. Ve a [replicate.com](https://replicate.com/)
2. Crea cuenta y ve a Account → API tokens
3. Crea un nuevo token (empieza con `r8_`)
4. Copia y pega en la configuración

#### Hugging Face (Gratis limitado)
1. Ve a [huggingface.co](https://huggingface.co/)
2. Crea cuenta y ve a Settings → Access Tokens
3. Crea un token (empieza con `hf_`)
4. Copia y pega en la configuración

#### CivitAI (Opcional - mejora límites)
1. Ve a [civitai.com](https://civitai.com/)
2. Crea cuenta y ve a Account → API Keys
3. Genera una API key
4. Copia y pega en la configuración

## 📖 Guía de Uso

### 🎨 Generador de Imágenes
1. **Configura una API key** (Stability AI recomendado)
2. **Escribe un prompt** descriptivo
3. **Ajusta parámetros** (dimensiones, pasos, CFG scale)
4. **Haz clic en "Generar"**
5. **Descarga tus imágenes**

### 🎬 Generador de Videos
1. **Configura Replicate API key** (único servicio que soporta videos)
2. **Escribe un prompt** para el video
3. **Ajusta parámetros** (frames, FPS, motion strength)
4. **Genera tu video**

### 📚 Navegador de Modelos
1. **Explora modelos** de CivitAI
2. **Filtra por tipo** (Checkpoint, LoRA, ControlNet, etc.)
3. **Busca modelos específicos**
4. **Descarga modelos** para uso local

### ⚙️ Gestión de Modelos
1. **Ve tus modelos instalados**
2. **Gestiona el almacenamiento**
3. **Elimina modelos** no utilizados

## 🔧 Configuración Avanzada

### Parámetros de Generación
- **Steps**: 20-50 (más pasos = mejor calidad, más tiempo)
- **CFG Scale**: 7-12 (qué tan bien sigue el prompt)
- **Sampler**: DPM++ 2M Karras (recomendado)
- **Dimensiones**: 512x512 a 1024x1024

### Optimización de Costos
- **Hugging Face**: Gratis para experimentar
- **Replicate**: Buena relación calidad-precio
- **Stability AI**: Mejor calidad, más caro

## 🚨 Solución de Problemas

### Sin API Keys
- La aplicación funciona con datos de demostración
- Para generar contenido real, configura al menos una API key

### Errores de Conexión
- Verifica que la API key sea correcta
- Usa el botón "Test" para verificar conexión
- Revisa tu saldo en el servicio correspondiente

### Modelos de CivitAI
- Los modelos se muestran con datos reales de CivitAI
- La descarga es simulada (en producción requiere backend)
- CivitAI API key es opcional pero mejora límites

## 🌟 Características Técnicas

### Frontend
- **React 18** con TypeScript
- **Tailwind CSS** para estilos
- **Lucide React** para iconos
- **Vite** como bundler

### Backend
- **Node.js** con Express
- **Proxy seguro** para APIs externas
- **Gestión de archivos** para modelos descargados
- **CORS configurado** para desarrollo

### Servicios Integrados
- **Stability AI API** para imágenes de alta calidad
- **Replicate API** para imágenes y videos
- **Hugging Face API** para modelos gratuitos
- **CivitAI API** para navegación de modelos

### Características de UX
- **Responsive design** para móvil y desktop
- **Tema oscuro/claro** automático
- **Multiidioma** con traducciones completas
- **Infinite scroll** en navegador de modelos
- **Progress tracking** real para generaciones
- **Descarga real** de modelos de CivitAI

## 📝 Notas Importantes

- **✅ Funcionalidad Real**: Todas las funciones ahora son completamente operativas
- **🔒 Seguridad**: Las API keys se manejan de forma segura a través del backend
- **💰 Costos**: Cada servicio cobra por uso real, revisa sus precios
- **📊 Límites**: Respeta los límites de rate de cada API
- **🎯 Calidad**: Stability AI > Replicate > Hugging Face
- **🎬 Videos**: Solo disponible con Replicate (funcionalidad real)
- **📁 Modelos**: Descarga real de modelos desde CivitAI
- **🚀 Backend**: Servidor Node.js incluido para funcionalidad completa

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver `LICENSE` para más detalles.

## 🆘 Soporte

Si tienes problemas:
1. Revisa la guía de configuración integrada
2. Verifica tus API keys
3. Consulta la documentación de cada servicio
4. Abre un issue en GitHub

---

**¡Disfruta creando contenido increíble con IA! 🎨✨** 