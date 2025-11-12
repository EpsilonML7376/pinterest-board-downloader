// Content script para Pinterest Board Downloader

(function() {
  'use strict';

  let downloadButton = null;
  let isDownloading = false;

  // Función para verificar si estamos en un tablero
  function isOnBoardPage() {
    const url = window.location.href;
    // Pinterest boards tienen URLs como: pinterest.com/username/board-name/
    return url.match(/pinterest\.com\/[^\/]+\/[^\/]+\/?$/);
  }

  // Función para obtener el nombre del tablero
  function getBoardName() {
    // Intentar obtener el nombre del tablero del título de la página
    const pageTitle = document.title;
    if (pageTitle) {
      const match = pageTitle.match(/^(.+?)\s*(?:\||on Pinterest)/);
      if (match) {
        return sanitizeFilename(match[1]);
      }
    }
    
    // Alternativa: obtener del URL
    const urlParts = window.location.pathname.split('/').filter(p => p);
    if (urlParts.length >= 2) {
      return sanitizeFilename(urlParts[1]);
    }
    
    return 'pinterest-board';
  }

  // Función para sanitizar nombres de archivo
  function sanitizeFilename(name) {
    return name
      .replace(/[<>:"/\\|?*]/g, '-')
      .replace(/\s+/g, '_')
      .trim()
      .substring(0, 100);
  }

  // Función para crear el botón de descarga
  function createDownloadButton() {
    if (downloadButton) return;

    downloadButton = document.createElement('button');
    downloadButton.id = 'pinterest-downloader-btn';
    downloadButton.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 16L7 11L8.4 9.6L11 12.2V4H13V12.2L15.6 9.6L17 11L12 16Z" fill="currentColor"/>
        <path d="M20 18H4V20H20V18Z" fill="currentColor"/>
      </svg>
      <span>Descargar Tablero</span>
    `;
    downloadButton.className = 'pinterest-downloader-button';
    
    downloadButton.addEventListener('click', handleDownload);
    
    // Agregar tooltip con información del zoom
    downloadButton.title = '⚠️ IMPORTANTE: Pon el zoom al 25% antes de descargar (Ctrl + -)';
    
    document.body.appendChild(downloadButton);
  }

  // Función para mostrar progreso
  function updateButtonState(text, isLoading = false) {
    if (!downloadButton) return;
    
    const span = downloadButton.querySelector('span');
    if (span) {
      span.textContent = text;
    }
    
    if (isLoading) {
      downloadButton.classList.add('loading');
      downloadButton.disabled = true;
    } else {
      downloadButton.classList.remove('loading');
      downloadButton.disabled = false;
    }
  }

  // Función para hacer scroll y cargar todas las imágenes
  async function scrollToLoadAll() {
    updateButtonState('Cargando imágenes...', true);
    
    let lastHeight = document.body.scrollHeight;
    let scrollAttempts = 0;
    const maxAttempts = 100; // Límite de seguridad
    
    while (scrollAttempts < maxAttempts) {
      // Scroll hasta el final
      window.scrollTo(0, document.body.scrollHeight);
      
      // Esperar a que carguen nuevas imágenes
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const newHeight = document.body.scrollHeight;
      
      // Si no hay más contenido que cargar, terminamos
      if (newHeight === lastHeight) {
        break;
      }
      
      lastHeight = newHeight;
      scrollAttempts++;
      
      updateButtonState(`Cargando imágenes... (${scrollAttempts})`, true);
    }
    
    // Volver al inicio
    window.scrollTo(0, 0);
  }

  // Función para extraer URLs de imágenes en máxima calidad
  function extractImageUrls() {
    const imageUrls = new Set();
    
    // Buscar todas las imágenes en la página
    const images = document.querySelectorAll('img[src*="pinimg.com"]');
    
    images.forEach(img => {
      let url = img.src;
      
      // Convertir a URL de máxima calidad (originals)
      // URLs de Pinterest pueden ser:
      // - i.pinimg.com/236x/... (miniatura)
      // - i.pinimg.com/474x/... (pequeña)
      // - i.pinimg.com/736x/... (mediana)
      // - i.pinimg.com/originals/... (original)
      
      if (url.includes('pinimg.com')) {
        // Reemplazar el tamaño por 'originals' para obtener la máxima calidad
        url = url.replace(/\/\d+x\//, '/originals/');
        
        // Algunos pins tienen URLs con parámetros, los limpiamos
        url = url.split('?')[0];
        
        imageUrls.add(url);
      }
    });
    
    // También buscar en atributos srcset y data-src
    const lazyImages = document.querySelectorAll('[srcset*="pinimg.com"], [data-src*="pinimg.com"]');
    lazyImages.forEach(img => {
      const srcset = img.getAttribute('srcset') || img.getAttribute('data-src') || '';
      const urls = srcset.split(',').map(s => s.trim().split(' ')[0]);
      
      urls.forEach(url => {
        if (url.includes('pinimg.com')) {
          url = url.replace(/\/\d+x\//, '/originals/').split('?')[0];
          imageUrls.add(url);
        }
      });
    });
    
    return Array.from(imageUrls);
  }

  // Función principal para manejar la descarga
  async function handleDownload() {
    if (isDownloading) return;
    
    // Advertencia sobre el zoom
    const confirmZoom = confirm(
      `⚠️ IMPORTANTE: Antes de continuar, asegúrate de que el zoom de tu navegador esté al 25%.\n\n` +
      `Para ajustar el zoom:\n` +
      `• Presiona Ctrl + - varias veces hasta llegar al 25%\n` +
      `• O ve a Configuración → Zoom → 25%\n\n` +
      `Esto es necesario para que Pinterest cargue TODAS las imágenes del tablero.\n\n` +
      `¿Ya tienes el zoom al 25%?`
    );
    if (!confirmZoom) {
      return;
    }
    
    isDownloading = true;
    
    try {
      // Paso 1: Hacer scroll para cargar todas las imágenes
      await scrollToLoadAll();
      
      // Paso 2: Extraer URLs de imágenes
      updateButtonState('Extrayendo imágenes...', true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const imageUrls = extractImageUrls();
      
      if (imageUrls.length === 0) {
        alert('No se encontraron imágenes en este tablero.');
        updateButtonState('Descargar Tablero', false);
        isDownloading = false;
        return;
      }
      
      updateButtonState(`Encontradas ${imageUrls.length} imágenes`, true);
      
      // Paso 3: Enviar al background script para descargar
      const boardName = getBoardName();
      
      chrome.runtime.sendMessage({
        action: 'downloadImages',
        urls: imageUrls,
        boardName: boardName
      }, (response) => {
        if (response && response.success) {
          updateButtonState(`✓ ${imageUrls.length} imágenes descargadas`, false);
          setTimeout(() => {
            updateButtonState('Descargar Tablero', false);
          }, 3000);
        } else {
          updateButtonState('Error en descarga', false);
          alert('Hubo un error al iniciar las descargas. Revisa los permisos de la extensión.');
          setTimeout(() => {
            updateButtonState('Descargar Tablero', false);
          }, 3000);
        }
        isDownloading = false;
      });
      
    } catch (error) {
      console.error('Error durante la descarga:', error);
      updateButtonState('Error', false);
      alert('Ocurrió un error: ' + error.message);
      setTimeout(() => {
        updateButtonState('Descargar Tablero', false);
      }, 3000);
      isDownloading = false;
    }
  }

  // Función para inicializar el botón
  function init() {
    if (isOnBoardPage()) {
      // Esperar a que la página cargue completamente
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createDownloadButton);
      } else {
        createDownloadButton();
      }
    }
  }

  // Observar cambios de URL (Pinterest es una SPA)
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      
      // Remover botón anterior si existe
      if (downloadButton) {
        downloadButton.remove();
        downloadButton = null;
      }
      
      // Verificar si estamos en un tablero y crear nuevo botón
      if (isOnBoardPage()) {
        setTimeout(createDownloadButton, 1000);
      }
    }
  }).observe(document, { subtree: true, childList: true });

  // Iniciar
  init();
})();

