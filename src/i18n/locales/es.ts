import type { Messages } from "./en";

export const es: Messages = {
	// shared
	"common.cancel": "Cancelar",
	"common.continue": "Continuar",
	"common.done": "Listo",
	"common.close": "Cerrar",

	// tabs
	"tab.files": "Archivos",
	"tab.storage": "Almacenamiento",

	// files
	"files.search": "Buscar en esta carpeta",
	"files.searching": "Buscando…",
	"files.found": "{n} encontrados",
	"files.foundMore":
		"Se muestran los primeros {n}. Prueba con una búsqueda más concreta.",
	"files.noMatch": "No se ha encontrado nada.",
	"files.empty": "Esta carpeta está vacía.",
	"files.loading": "Cargando…",
	"files.unreadable": "No se puede leer esta carpeta.",
	"files.accessBanner":
		"Para explorar tu almacenamiento, la app necesita «Acceso a todos los archivos». Toca para permitirlo.",
	"files.accessHint":
		"¿Faltan archivos? Comprueba que «Acceso a todos los archivos» esté permitido para esta app.",
	"files.accessButton": "Permitir acceso",
	"files.up": "Subir un nivel",
	"files.clearSearch": "Borrar búsqueda",
	"files.folder": "Carpeta",
	"files.openFailedTitle": "No se pudo abrir el archivo",
	"files.noApp":
		"Ninguna app de este teléfono puede abrir este tipo de archivo.",
	"files.openError": "Algo salió mal al abrirlo.",

	// selecting
	"select.count": "{n} seleccionados",
	"select.cancel": "Cancelar selección",
	"select.all": "Seleccionar todo",

	// actions
	"action.copy": "Copiar",
	"action.move": "Mover",
	"action.delete": "Eliminar",
	"clip.copy": "Copiar: {n}",
	"clip.move": "Mover: {n}",
	"clip.paste": "Pegar aquí",

	// delete
	"delete.title": "¿Eliminar definitivamente?",
	"delete.body":
		"Seleccionados: {n}. Se eliminarán de forma permanente y no se podrán recuperar.",

	// working
	"op.copying": "Copiando…",
	"op.moving": "Moviendo…",
	"op.deleting": "Eliminando…",
	"op.progress": "{done} de {total}",
	"op.stop": "Detener",
	"op.problems": "Terminado, con problemas",
	"op.stopped": "Detenido",
	"op.completed": "Completados: {n}",
	"op.notDone": "No se pudo:",
	"op.more": "…y {n} más",
	"op.cantTitle": "No se puede hacer",

	// problems
	"op.needWrite":
		"Para copiar, mover o eliminar archivos, permite que la app acceda a tu almacenamiento.",
	"op.err.itself": "Una carpeta no puede ir dentro de sí misma.",
	"op.err.sd": "Sin acceso a la tarjeta SD.",
	"op.err.other": "Algo salió mal.",

	// new folder
	"folder.new": "Nueva carpeta",
	"folder.namePlaceholder": "Nombre de la carpeta",
	"folder.create": "Crear",
	"folder.err.empty": "Escribe un nombre para la carpeta.",
	"folder.err.invalid": "Ese nombre no es válido. No puede contener «/».",
	"folder.err.exists": "Ya hay un archivo o una carpeta con ese nombre aquí.",
	"folder.err.failed": "No se pudo crear la carpeta.",

	// network shares
	"files.remoteError": "No se puede acceder a este recurso compartido.",
	"files.opening": "Abriendo {name}…",
	"share.add": "Añadir recurso compartido",
	"share.edit": "Editar recurso compartido",
	"share.remove": "Quitar recurso compartido",
	"share.removeBody":
		"«{name}» se quitará de esta app. No se borra nada del servidor.",
	"share.name": "Nombre",
	"share.namePlaceholder": "Mi NAS",
	"share.protocol": "Tipo",
	"share.host": "Dirección del servidor",
	"share.hostPlaceholder": "192.168.1.10 o nas.local",
	"share.port": "Puerto",
	"share.shareName": "Carpeta compartida",
	"share.shareNamePlaceholder": "Nombre del recurso en el servidor",
	"share.root": "Carpeta de inicio (opcional)",
	"share.user": "Usuario",
	"share.userHint": "Déjalo vacío para acceso de invitado o anónimo.",
	"share.password": "Contraseña",
	"share.test": "Probar conexión",
	"share.testing": "Probando…",
	"share.testOk": "Conectado.",
	"share.testFail": "No se pudo conectar. {detail}",
	"share.save": "Guardar",
	"share.err.name": "Ponle un nombre al recurso.",
	"share.err.host": "Escribe la dirección del servidor.",
	"share.err.port": "El puerto debe ser un número del 1 al 65535.",
	"share.err.share": "Escribe el nombre de la carpeta compartida.",
	"share.err.save": "No se pudo guardar el recurso.",
	"share.unavailable":
		"Los recursos de red no están disponibles en esta versión de la app.",

	// gallery
	"tab.gallery": "Galería",
	"gallery.camera": "Cámara",
	"gallery.count": "{n} elementos",
	"gallery.hide": "Ocultar esta galería",
	"gallery.unhide": "Volver a mostrar esta galería",
	"gallery.showHidden": "Mostrar galerías ocultas",
	"gallery.hideHidden": "Dejar de mostrar galerías ocultas",
	"gallery.empty": "No se encontraron fotos ni vídeos.",
	"gallery.allHidden":
		"Todas las galerías están ocultas. Toca el botón del ojo para mostrarlas.",
	"gallery.unavailable":
		"La galería no está disponible en esta versión de la app.",
	"gallery.error": "No se pudieron leer tus fotos y vídeos.",
	"gallery.byDay": "Días",
	"gallery.byMonth": "Meses",
	"gallery.byYear": "Años",
	"gallery.videoError": "Este vídeo no se puede reproducir.",
	"gallery.close": "Cerrar",
	"gallery.addFolder": "Añadir esta carpeta a la Galería",
	"gallery.removeFolder": "Quitar esta carpeta de la Galería",
	"gallery.added":
		"Añadida a la Galería. Las fotos y vídeos de esta carpeta y sus subcarpetas aparecerán en la pestaña Galería.",
	"gallery.included": "Esta carpeta ya forma parte de la Galería.",
	"gallery.removeSource": "Quitar «{name}» de la Galería",
	"gallery.loadError":
		"No se pudo obtener este archivo del recurso compartido.",

	// sd card
	"sd.title": "Permitir acceso a la tarjeta SD",
	"sd.body":
		"Android solo deja que las apps cambien archivos de una tarjeta SD cuando lo permites. En la siguiente pantalla elige la carpeta principal de la tarjeta SD y toca «Usar esta carpeta». Solo tendrás que hacerlo una vez.",
	"sd.choose": "Elegir carpeta",
	"sd.wrong":
		"Esa no es la carpeta principal de la tarjeta SD. Inténtalo de nuevo y elige el nivel superior.",

	// sorting
	"sort.button": "Ordenar",
	"sort.title": "Ordenar archivos",
	"sort.by": "Ordenar por",
	"sort.order": "Orden",
	"sort.name": "Nombre",
	"sort.date": "Fecha de modificación",
	"sort.size": "Tamaño",
	"sort.nameAsc": "De la A a la Z",
	"sort.nameDesc": "De la Z a la A",
	"sort.dateAsc": "Más antiguos primero",
	"sort.dateDesc": "Más recientes primero",
	"sort.sizeAsc": "Más pequeños primero",
	"sort.sizeDesc": "Más grandes primero",

	// quick places
	"place.internal": "Almacenamiento interno",
	"place.sd": "Tarjeta SD",
	"place.downloads": "Descargas",
	"place.camera": "Cámara",
	"place.documents": "Documentos",
	"place.pictures": "Imágenes",
	"place.music": "Música",
	"place.movies": "Películas",

	// storage
	"storage.device": "Almacenamiento del dispositivo",
	"storage.usedOf": "{used} usados de {total}",
	"storage.free": "{free} libres",
	"storage.unavailable": "No se pudieron leer los datos de almacenamiento.",
	"storage.analyze": "Analizar",
	"storage.analyzeHint":
		"Analiza tus archivos para ver qué ocupa espacio. Puede tardar un rato en un teléfono lleno.",
	"storage.again": "Analizar de nuevo",
	"storage.stop": "Detener",
	"storage.scanning": "Analizando… {files} archivos · {size}",
	"storage.stopped": "Análisis detenido, así que estas cifras son parciales.",
	"storage.scanned": "{files} archivos · {size}",
	"storage.byType": "Por tipo",
	"storage.byFolder": "Carpetas más grandes",
	"storage.rootFiles": "Archivos sueltos",
	"storage.skipped": "Algunas carpetas no se pudieron leer y se omitieron.",
	"storage.note":
		"Solo se cuenta lo que esta app puede leer, así que las cifras pueden diferir de las del sistema.",
	"kind.image": "Imágenes",
	"kind.video": "Vídeos",
	"kind.audio": "Audio",
	"kind.document": "Documentos",
	"kind.archive": "Archivos comprimidos",
	"kind.apk": "Apps",
	"kind.other": "Otros",

	// settings
	"settings.title": "Ajustes",
	"settings.language": "Idioma",
	"settings.languageHint":
		"«Predeterminado del sistema» sigue el idioma de tu teléfono, y usa inglés si tu idioma no está disponible.",
	"settings.languageSystem": "Predeterminado del sistema",
	"settings.files": "Archivos",
	"settings.showHidden": "Mostrar archivos ocultos",
	"settings.showHiddenHint":
		"Archivos y carpetas cuyo nombre empieza por un punto.",
	"settings.haptics": "Vibración",
	"settings.hapticsToggle": "Respuesta háptica",
	"settings.hapticsHint": "Vibraciones cortas al tocar botones.",
	"settings.hapticsTriggers": "Elige qué vibra",
	"settings.hapticsStrength": "Intensidad de la vibración",
	"settings.hapticsStrengthHint":
		"Desliza hacia la derecha para una vibración más intensa.",
	"haptics.done": "Botón Listo",
	"haptics.settings": "Botón de ajustes",
	"haptics.tab": "Cambiar de pestaña",
	"haptics.folder": "Abrir una carpeta",
	"haptics.up": "Subir una carpeta",
	"haptics.file": "Abrir un archivo",
	"haptics.place": "Accesos rápidos (Descargas, Cámara…)",
	"haptics.refresh": "Tirar para actualizar",
	"haptics.scan": "Botones de análisis (Almacenamiento)",
	"haptics.action": "Otros botones",
	"haptics.error": "Errores",
	"settings.theme": "Tema",
	"settings.presets": "Preajustes",
	"role.background": "Fondo",
	"role.card": "Tarjetas",
	"role.text": "Texto",
	"role.accent": "Contraste / acento",
	"color.custom": "Color personalizado",
	"color.hue": "Tono",
	"color.saturation": "Saturación",
	"color.lightness": "Luminosidad",
	"color.hex": "Código hex",
	"color.apply": "Aplicar",
	"settings.themeTransfer": "Compartir temas",
	"settings.exportTheme": "Exportar tema",
	"settings.importTheme": "Importar tema",
	"settings.importHint":
		"Pega un tema exportado desde esta app o desde cualquier app que use los mismos nombres de color: background, card, text y accent.",
	"settings.importInvalid":
		"Ese no es un tema válido. Necesita background, card, text y accent, cada uno como un color #RRGGBB.",
	"settings.importButton": "Importar",
	"preset.navy": "Marino",
	"preset.midnight": "Medianoche",
	"preset.paper": "Papel",
	"preset.forest": "Bosque",
	"preset.grape": "Uva",
	"settings.reset": "Restablecer",
	"settings.resetHint":
		"Devuelve el idioma, los archivos ocultos, la vibración y los colores a sus valores predeterminados. Tus archivos nunca se tocan.",
	"settings.resetButton": "Restablecer ajustes",
	"settings.resetTitle": "¿Restablecer ajustes?",
	"settings.resetBody":
		"El idioma, los archivos ocultos, la vibración y los colores vuelven a sus valores predeterminados.",

	// about
	"credits.about": "Acerca de",
	"about.tagline": "Explora, busca y descubre qué ocupa tu espacio.",
	"credits.madeBy": "Hecho por {developer}.",
	"credits.icons": "{ionicons} de {ionic}.",
	"credits.kofi": "Si algún día te apetece, ¡tengo Ko-fi!",
};
