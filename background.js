// Background service worker para Pinterest Board Downloader

// Escuchar mensajes del content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'downloadImages') {
    handleDownloadImages(request.urls, request.boardName)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('Error en descarga:', error);
        sendResponse({ success: false, error: error.message });
      });
    
    // Retornar true para mantener el canal de respuesta abierto
    return true;
  }
});

// Función para descargar todas las imágenes
async function handleDownloadImages(urls, boardName) {
  if (!urls || urls.length === 0) {
    throw new Error('No hay URLs para descargar');
  }

  console.log(`Iniciando descarga de ${urls.length} imágenes del tablero: ${boardName}`);

  // Descargar imágenes con límite de concurrencia
  const concurrentLimit = 5; // Descargar 5 a la vez para no saturar
  const delay = 500; // Delay entre lotes (ms)

  for (let i = 0; i < urls.length; i += concurrentLimit) {
    const batch = urls.slice(i, i + concurrentLimit);
    const promises = batch.map((url, index) => 
      downloadImage(url, boardName, i + index + 1)
    );
    
    await Promise.all(promises);
    
    // Pequeña pausa entre lotes
    if (i + concurrentLimit < urls.length) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  console.log('Descarga completada');
}

// Función para descargar una imagen individual
async function downloadImage(url, boardName, index) {
  try {
    // Obtener la extensión del archivo desde la URL
    const urlWithoutParams = url.split('?')[0];
    const extension = urlWithoutParams.substring(urlWithoutParams.lastIndexOf('.')) || '.jpg';
    
    // Crear nombre de archivo
    const filename = `${boardName}/imagen_${String(index).padStart(4, '0')}${extension}`;
    
    // Iniciar descarga usando Chrome Downloads API
    await chrome.downloads.download({
      url: url,
      filename: filename,
      conflictAction: 'uniquify', // Crear nombre único si ya existe
      saveAs: false // No preguntar al usuario dónde guardar
    });
    
    console.log(`Descargando: ${filename}`);
    
  } catch (error) {
    console.error(`Error descargando ${url}:`, error);
    // No lanzar error para no detener las demás descargas
  }
}

// Listener para cuando se completa una descarga (opcional, para logging)
chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state && delta.state.current === 'complete') {
    console.log(`Descarga completada: ID ${delta.id}`);
  } else if (delta.state && delta.state.current === 'interrupted') {
    console.error(`Descarga interrumpida: ID ${delta.id}`);
  }
});

console.log('Pinterest Board Downloader - Service Worker iniciado');


