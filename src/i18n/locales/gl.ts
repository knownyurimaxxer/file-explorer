import type { Messages } from "./en";

export const gl: Messages = {
	// shared
	"common.cancel": "Cancelar",
	"common.continue": "Continuar",
	"common.done": "Feito",
	"common.close": "Pechar",

	// tabs
	"tab.files": "Ficheiros",
	"tab.storage": "Almacenamento",

	// files
	"files.search": "Buscar neste cartafol",
	"files.searching": "Buscando…",
	"files.found": "{n} atopados",
	"files.foundMore":
		"Móstranse os primeiros {n}. Proba cunha busca máis concreta.",
	"files.noMatch": "Non se atopou nada.",
	"files.empty": "Este cartafol está baleiro.",
	"files.loading": "Cargando…",
	"files.unreadable": "Non se pode ler este cartafol.",
	"files.accessBanner":
		"Para explorar o teu almacenamento, a app precisa «Acceso a todos os ficheiros». Toca para permitilo.",
	"files.accessHint":
		"Fáltanche ficheiros? Comproba que «Acceso a todos os ficheiros» estea permitido para esta app.",
	"files.accessButton": "Permitir acceso",
	"files.up": "Subir un nivel",
	"files.clearSearch": "Borrar a busca",
	"files.folder": "Cartafol",
	"files.openFailedTitle": "Non se puido abrir o ficheiro",
	"files.noApp":
		"Ningunha app deste teléfono pode abrir este tipo de ficheiro.",
	"files.openError": "Algo saíu mal ao abrilo.",

	// selecting
	"select.count": "{n} seleccionados",
	"select.cancel": "Cancelar a selección",
	"select.all": "Seleccionar todo",

	// actions
	"action.copy": "Copiar",
	"action.move": "Mover",
	"action.delete": "Eliminar",
	"clip.copy": "Copiar: {n}",
	"clip.move": "Mover: {n}",
	"clip.paste": "Pegar aquí",

	// delete
	"delete.title": "Eliminar definitivamente?",
	"delete.body":
		"Seleccionados: {n}. Eliminaranse de forma permanente e non se poderán recuperar.",

	// working
	"op.copying": "Copiando…",
	"op.moving": "Movendo…",
	"op.deleting": "Eliminando…",
	"op.progress": "{done} de {total}",
	"op.stop": "Deter",
	"op.problems": "Rematado, con problemas",
	"op.stopped": "Detido",
	"op.completed": "Completados: {n}",
	"op.notDone": "Non se puido:",
	"op.more": "…e {n} máis",
	"op.cantTitle": "Non se pode facer",

	// problems
	"op.needWrite":
		"Para copiar, mover ou eliminar ficheiros, permite que a app acceda ao teu almacenamento.",
	"op.err.itself": "Un cartafol non pode ir dentro de si mesmo.",
	"op.err.sd": "Sen acceso á tarxeta SD.",
	"op.err.other": "Algo saíu mal.",

	// new folder
	"folder.new": "Novo cartafol",
	"folder.namePlaceholder": "Nome do cartafol",
	"folder.create": "Crear",
	"folder.err.empty": "Escribe un nome para o cartafol.",
	"folder.err.invalid": "Ese nome non é válido. Non pode conter «/».",
	"folder.err.exists": "Xa hai un ficheiro ou un cartafol con ese nome aquí.",
	"folder.err.failed": "Non se puido crear o cartafol.",

	// network shares
	"files.remoteError": "Non se pode acceder a este recurso compartido.",
	"files.opening": "Abrindo {name}…",
	"share.add": "Engadir recurso compartido",
	"share.edit": "Editar recurso compartido",
	"share.remove": "Quitar recurso compartido",
	"share.removeBody":
		"«{name}» quitarase desta app. Non se borra nada do servidor.",
	"share.name": "Nome",
	"share.namePlaceholder": "O meu NAS",
	"share.protocol": "Tipo",
	"share.host": "Enderezo do servidor",
	"share.hostPlaceholder": "192.168.1.10 ou nas.local",
	"share.port": "Porto",
	"share.shareName": "Cartafol compartido",
	"share.shareNamePlaceholder": "Nome do recurso no servidor",
	"share.root": "Cartafol de inicio (opcional)",
	"share.user": "Usuario",
	"share.userHint": "Déixao baleiro para acceso de convidado ou anónimo.",
	"share.password": "Contrasinal",
	"share.test": "Probar a conexión",
	"share.testing": "Probando…",
	"share.testOk": "Conectado.",
	"share.testFail": "Non se puido conectar. {detail}",
	"share.save": "Gardar",
	"share.err.name": "Ponlle un nome ao recurso.",
	"share.err.host": "Escribe o enderezo do servidor.",
	"share.err.port": "O porto debe ser un número do 1 ao 65535.",
	"share.err.share": "Escribe o nome do cartafol compartido.",
	"share.err.save": "Non se puido gardar o recurso.",
	"share.unavailable":
		"Os recursos de rede non están dispoñibles nesta versión da app.",

	// gallery
	"tab.gallery": "Galería",
	"gallery.camera": "Cámara",
	"gallery.count": "{n} elementos",
	"gallery.hide": "Ocultar esta galería",
	"gallery.unhide": "Volver amosar esta galería",
	"gallery.empty": "Non se atoparon fotos nin vídeos.",
	"gallery.allHidden":
		"Todas as galerías están ocultas. Activa «Mostrar ficheiros e galerías ocultos» nos axustes para velas.",
	"gallery.unavailable":
		"A galería non está dispoñible nesta versión da app.",
	"gallery.error": "Non se puideron ler as túas fotos e vídeos.",
	"gallery.byDay": "Días",
	"gallery.byMonth": "Meses",
	"gallery.byYear": "Anos",
	"gallery.videoError": "Este vídeo non se pode reproducir.",
	"gallery.close": "Pechar",
	"gallery.loadError":
		"Non se puido obter este ficheiro do recurso compartido.",

	// choosing files for another app
	"picker.title": "Escolle un ficheiro",
	"picker.titleMany": "Escolle ficheiros",
	"picker.done": "Feito ({n})",

	// auto upload to a network share
	"backup.section": "Subida automática",
	"backup.row": "Subida automática a un recurso de rede",
	"backup.rowHint":
		"Move as fotos e vídeos antigos dos cartafoles que escollas a un cartafol dun recurso de rede, segundo un horario.",
	"backup.rowNoShares":
		"Engade primeiro un recurso de rede (o chip + da pestana Ficheiros). Despois poderás vincular cartafoles aquí.",
	"backup.rowOn": "{day} ás {time} · {n} vinculados",
	"backup.title": "Subida automática",
	"backup.intro":
		"As fotos e vídeos dos cartafoles vinculados con máis antigüidade que o tempo indicado móvense ao recurso: súbense, compróbanse e bórranse do teléfono. A Galería mostra cada parella vinculada como unha soa galería.",
	"backup.enable": "Activar a subida automática",
	"backup.enableNeedsLink": "Vincula antes polo menos un cartafol.",
	"backup.linked": "Cartafoles vinculados",
	"backup.noLinked": "Aínda non hai cartafoles vinculados.",
	"backup.link": "Vincular un cartafol",
	"backup.unlink": "Desvincular",
	"backup.unlinkBody": "«{name}» deixará de subirse. Non se borra nada.",
	"backup.schedule": "Horario",
	"backup.day": "Día",
	"backup.time": "Hora",
	"backup.minAge": "Só ficheiros con máis de (horas)",
	"backup.minAgeHint":
		"Os ficheiros máis recentes quedan no teléfono ata acadar esta antigüidade.",
	"backup.network": "Rede",
	"backup.cellular": "Usar tamén datos móbiles",
	"backup.cellularHint": "Desactivado: só funciona con Wi-Fi.",
	"backup.status": "Última execución",
	"backup.never": "Aínda non se executou.",
	"backup.lastRun": "{when}: {n} movidos, {failed} con erro",
	"backup.running": "Executándose agora…",
	"backup.queued": "Agardando para comezar (precisa a rede que permitiches)…",
	"backup.runNow": "Executar agora",
	"backup.runNowHint": "Execútase unha vez, en canto a rede o permita.",
	"backup.next": "Próxima execución: {when}",
	"backup.noAccess":
		"Precisa «Acceso a todos os ficheiros» para borrar as copias do teléfono. Permítoo nos axustes do teléfono.",
	"backup.errorMsg": "Problema: {detail}",
	"backup.stopped":
		"A última execución detívose antes de rematar; continuará a próxima vez.",
	"backup.pickLocal": "Escolle un cartafol do teléfono",
	"backup.pickRemote": "Escolle un cartafol do recurso",
	"backup.pickRemoteUse": "Usar este cartafol",
	"backup.pickShares": "Recursos de rede",
	"backup.pickEmpty": "Non hai cartafoles aquí.",
	"backup.pickError": "Non se pode ler este cartafol.",
	"backup.noGalleries": "Non se atoparon galerías no teléfono.",
	"backup.notificationTitle": "Subida automática",
	"backup.notificationText": "Movendo fotos e vídeos ao recurso de rede",

	// sd card
	"sd.title": "Permitir o acceso á tarxeta SD",
	"sd.body":
		"Android só deixa que as apps cambien ficheiros dunha tarxeta SD cando o permites. Na seguinte pantalla escolle o cartafol principal da tarxeta SD e toca «Usar este cartafol». Só terás que facelo unha vez.",
	"sd.choose": "Escoller cartafol",
	"sd.wrong":
		"Ese non é o cartafol principal da tarxeta SD. Téntao de novo e escolle o nivel superior.",

	// sorting
	"sort.button": "Ordenar",
	"sort.title": "Ordenar ficheiros",
	"sort.by": "Ordenar por",
	"sort.order": "Orde",
	"sort.name": "Nome",
	"sort.date": "Data de modificación",
	"sort.size": "Tamaño",
	"sort.nameAsc": "De A a Z",
	"sort.nameDesc": "De Z a A",
	"sort.dateAsc": "Máis antigos primeiro",
	"sort.dateDesc": "Máis recentes primeiro",
	"sort.sizeAsc": "Máis pequenos primeiro",
	"sort.sizeDesc": "Máis grandes primeiro",

	// quick places
	"place.internal": "Almacenamento interno",
	"place.sd": "Tarxeta SD",
	"place.downloads": "Descargas",
	"place.camera": "Cámara",
	"place.documents": "Documentos",
	"place.pictures": "Imaxes",
	"place.music": "Música",
	"place.movies": "Películas",

	// storage
	"storage.device": "Almacenamento do dispositivo",
	"storage.usedOf": "{used} usados de {total}",
	"storage.free": "{free} libres",
	"storage.unavailable": "Non se puideron ler os datos de almacenamento.",
	"storage.analyze": "Analizar",
	"storage.analyzeHint":
		"Analiza os teus ficheiros para ver que ocupa espazo. Pode tardar un chisco nun teléfono cheo.",
	"storage.again": "Analizar de novo",
	"storage.stop": "Parar",
	"storage.scanning": "Analizando… {files} ficheiros · {size}",
	"storage.stopped": "Análise detida, así que estas cifras son parciais.",
	"storage.scanned": "{files} ficheiros · {size}",
	"storage.byType": "Por tipo",
	"storage.byFolder": "Cartafoles máis grandes",
	"storage.rootFiles": "Ficheiros soltos",
	"storage.skipped": "Algúns cartafoles non se puideron ler e omitíronse.",
	"storage.note":
		"Só se conta o que esta app pode ler, así que as cifras poden diferir das do sistema.",
	"kind.image": "Imaxes",
	"kind.video": "Vídeos",
	"kind.audio": "Audio",
	"kind.document": "Documentos",
	"kind.archive": "Ficheiros comprimidos",
	"kind.apk": "Apps",
	"kind.other": "Outros",

	// settings
	"settings.title": "Axustes",
	"settings.language": "Idioma",
	"settings.languageHint":
		"“Predeterminado do sistema” segue o idioma do teu teléfono e usa inglés se o teu idioma non está dispoñible.",
	"settings.languageSystem": "Predeterminado do sistema",
	"settings.files": "Ficheiros",
	"settings.showHidden": "Mostrar ficheiros e galerías ocultos",
	"settings.showHiddenHint":
		"Ficheiros e cartafoles cuxo nome comeza cun punto, e galerías que ocultaches mantendo premido na Galería.",
	"settings.haptics": "Vibración",
	"settings.hapticsToggle": "Resposta táctil",
	"settings.hapticsHint": "Vibracións curtas ao tocar botóns.",
	"settings.hapticsTriggers": "Elixe que vibra",
	"settings.hapticsStrength": "Intensidade da vibración",
	"settings.hapticsStrengthHint":
		"Desliza cara á dereita para unha vibración máis intensa.",
	"haptics.done": "Botón Feito",
	"haptics.settings": "Botón de axustes",
	"haptics.tab": "Cambiar de lapela",
	"haptics.folder": "Abrir un cartafol",
	"haptics.up": "Subir un cartafol",
	"haptics.file": "Abrir un ficheiro",
	"haptics.place": "Accesos rápidos (Descargas, Cámara…)",
	"haptics.refresh": "Tirar para actualizar",
	"haptics.scan": "Botóns de análise (Almacenamento)",
	"haptics.action": "Outros botóns",
	"haptics.error": "Erros",
	"settings.theme": "Tema",
	"settings.presets": "Predefinidos",
	"role.background": "Fondo",
	"role.card": "Tarxetas",
	"role.text": "Texto",
	"role.accent": "Contraste / acento",
	"color.custom": "Cor personalizada",
	"color.hue": "Ton",
	"color.saturation": "Saturación",
	"color.lightness": "Luminosidade",
	"color.hex": "Código hex",
	"color.apply": "Aplicar",
	"settings.themeTransfer": "Compartir temas",
	"settings.exportTheme": "Exportar tema",
	"settings.importTheme": "Importar tema",
	"settings.importHint":
		"Pega un tema exportado desde esta app ou desde calquera app que use os mesmos nomes de cor: background, card, text e accent.",
	"settings.importInvalid":
		"Ese non é un tema válido. Precisa background, card, text e accent, cada un como unha cor #RRGGBB.",
	"settings.importButton": "Importar",
	"preset.navy": "Mariño",
	"preset.midnight": "Medianoite",
	"preset.paper": "Papel",
	"preset.forest": "Bosque",
	"preset.grape": "Uva",
	"settings.reset": "Restablecer",
	"settings.resetHint":
		"Devolve o idioma, os ficheiros ocultos, a vibración e as cores aos seus valores predeterminados. Os teus ficheiros nunca se tocan.",
	"settings.resetButton": "Restablecer axustes",
	"settings.resetTitle": "Restablecer os axustes?",
	"settings.resetBody":
		"O idioma, os ficheiros ocultos, a vibración e as cores volven aos seus valores predeterminados.",

	// about
	"credits.about": "Acerca de",
	"about.tagline": "Explora, busca e descubre que ocupa o teu espazo.",
	"credits.madeBy": "Feito por {developer}.",
	"credits.icons": "{ionicons} de {ionic}.",
	"credits.kofi": "Se algún día che apetece, teño un Ko-fi!",
};
