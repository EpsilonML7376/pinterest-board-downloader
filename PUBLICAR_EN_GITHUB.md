# 📤 Publicar Extensión en GitHub

## Paso 1: Crear Repositorio en GitHub

1. Ve a [GitHub.com](https://github.com) e inicia sesión
2. Haz clic en el botón **"+"** (esquina superior derecha) → **"New repository"**
3. Configura el repositorio:
   - **Repository name**: `pinterest-board-downloader` (o el nombre que prefieras)
   - **Description**: "Extensión de Chrome para descargar tableros completos de Pinterest"
   - **Visibilidad**: Público o Privado (tu elección)
   - **NO marques** "Initialize with README" (ya tenemos uno)
   - **NO agregues** .gitignore ni licencia (ya están incluidos)
4. Haz clic en **"Create repository"**

## Paso 2: Conectar Repositorio Local con GitHub

Después de crear el repositorio, GitHub te mostrará instrucciones. Ejecuta estos comandos en la terminal:

```bash
# Agregar el repositorio remoto (reemplaza TU_USUARIO con tu usuario de GitHub)
git remote add origin https://github.com/TU_USUARIO/pinterest-board-downloader.git

# Cambiar nombre de rama a main (si es necesario)
git branch -M main

# Subir el código
git push -u origin main
```

## Paso 3: Verificar

1. Ve a tu repositorio en GitHub
2. Verifica que todos los archivos estén presentes
3. El README.md debería mostrarse automáticamente en la página principal

## 🎯 Opcional: Agregar Topics y Descripción

En la página de tu repositorio:
1. Haz clic en el engranaje ⚙️ junto a "About"
2. Agrega una descripción corta
3. Agrega topics: `chrome-extension`, `pinterest`, `javascript`, `web-scraping`

## 📝 Estructura del Repositorio

Tu repositorio debería tener esta estructura:

```
pinterest-board-downloader/
├── .gitignore
├── README.md
├── manifest.json
├── content.js
├── background.js
├── styles.css
└── icons/
    ├── icon16.png
    ├── icon48.png
    ├── icon128.png
    ├── icon.svg
    ├── generar_iconos.html
    └── LEEME.txt
```

## ✅ Listo

¡Tu extensión está ahora en GitHub y disponible para que otros la usen!

