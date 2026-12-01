import type { Messages } from "./en";

export const ca: Messages = {
	// shared
	"common.cancel": "Cancel·la",
	"common.continue": "Continua",
	"common.done": "Fet",
	"common.close": "Tanca",

	// tabs
	"tab.files": "Fitxers",
	"tab.storage": "Emmagatzematge",

	// files
	"files.search": "Cerca en aquesta carpeta",
	"files.searching": "Cercant…",
	"files.found": "{n} trobats",
	"files.foundMore":
		"Es mostren els primers {n}. Prova una cerca més concreta.",
	"files.noMatch": "No s'ha trobat res.",
	"files.empty": "Aquesta carpeta és buida.",
	"files.loading": "Carregant…",
	"files.unreadable": "No es pot llegir aquesta carpeta.",
	"files.accessBanner":
		"Per explorar el teu emmagatzematge, l'app necessita «Accés a tots els fitxers». Toca per permetre-ho.",
	"files.accessHint":
		"Et falten fitxers? Comprova que «Accés a tots els fitxers» estigui permès per a aquesta app.",
	"files.accessButton": "Permet l'accés",
	"files.up": "Puja un nivell",
	"files.clearSearch": "Esborra la cerca",
	"files.folder": "Carpeta",
	"files.openFailedTitle": "No s'ha pogut obrir el fitxer",
	"files.noApp": "Cap app d'aquest telèfon pot obrir aquest tipus de fitxer.",
	"files.openError": "Alguna cosa ha anat malament en obrir-lo.",

	// selecting
	"select.count": "{n} seleccionats",
	"select.cancel": "Cancel·la la selecció",
	"select.all": "Selecciona-ho tot",

	// actions
	"action.copy": "Copia",
	"action.move": "Mou",
	"action.delete": "Elimina",
	"clip.copy": "Copia: {n}",
	"clip.move": "Mou: {n}",
	"clip.paste": "Enganxa aquí",

	// delete
	"delete.title": "Vols eliminar-ho definitivament?",
	"delete.body":
		"Seleccionats: {n}. S'eliminaran de manera permanent i no es podran recuperar.",

	// working
	"op.copying": "Copiant…",
	"op.moving": "Movent…",
	"op.deleting": "Eliminant…",
	"op.progress": "{done} de {total}",
	"op.stop": "Atura",
	"op.problems": "Acabat, amb problemes",
	"op.stopped": "Aturat",
	"op.completed": "Completats: {n}",
	"op.notDone": "No s'ha pogut:",
	"op.more": "…i {n} més",
	"op.cantTitle": "No es pot fer",

	// problems
	"op.needWrite":
		"Per copiar, moure o eliminar fitxers, permet que l'app accedeixi al teu emmagatzematge.",
	"op.err.itself": "Una carpeta no pot anar dins d'ella mateixa.",
	"op.err.sd": "Sense accés a la targeta SD.",
	"op.err.other": "Alguna cosa ha anat malament.",

	// new folder
	"folder.new": "Carpeta nova",
	"folder.namePlaceholder": "Nom de la carpeta",
	"folder.create": "Crea",
	"folder.err.empty": "Escriu un nom per a la carpeta.",
	"folder.err.invalid": "Aquest nom no és vàlid. No pot contenir «/».",
	"folder.err.exists":
		"Ja hi ha un fitxer o una carpeta amb aquest nom aquí.",
	"folder.err.failed": "No s'ha pogut crear la carpeta.",

	// network shares
	"files.remoteError": "No es pot accedir a aquest recurs compartit.",
	"files.opening": "S'està obrint {name}…",
	"share.add": "Afegeix un recurs compartit",
	"share.edit": "Edita el recurs compartit",
	"share.remove": "Treu el recurs compartit",
	"share.removeBody":
		"«{name}» se suprimirà d'aquesta app. No s'esborra res del servidor.",
	"share.name": "Nom",
	"share.namePlaceholder": "El meu NAS",
	"share.protocol": "Tipus",
	"share.host": "Adreça del servidor",
	"share.hostPlaceholder": "192.168.1.10 o nas.local",
	"share.port": "Port",
	"share.shareName": "Carpeta compartida",
	"share.shareNamePlaceholder": "Nom del recurs al servidor",
	"share.root": "Carpeta d'inici (opcional)",
	"share.user": "Usuari",
	"share.userHint": "Deixa-ho buit per a accés de convidat o anònim.",
	"share.password": "Contrasenya",
	"share.test": "Prova la connexió",
	"share.testing": "Provant…",
	"share.testOk": "Connectat.",
	"share.testFail": "No s'ha pogut connectar. {detail}",
	"share.save": "Desa",
	"share.err.name": "Posa un nom al recurs.",
	"share.err.host": "Escriu l'adreça del servidor.",
	"share.err.port": "El port ha de ser un número de l'1 al 65535.",
	"share.err.share": "Escriu el nom de la carpeta compartida.",
	"share.err.save": "No s'ha pogut desar el recurs.",
	"share.unavailable":
		"Els recursos de xarxa no estan disponibles en aquesta versió de l'app.",

	// gallery
	"tab.gallery": "Galeria",
	"gallery.camera": "Càmera",
	"gallery.count": "{n} elements",
	"gallery.hide": "Amaga aquesta galeria",
	"gallery.unhide": "Torna a mostrar aquesta galeria",
	"gallery.empty": "No s'han trobat fotos ni vídeos.",
	"gallery.allHidden":
		"Totes les galeries estan amagades. Activa «Mostra els fitxers i les galeries ocults» als ajustos per veure-les.",
	"gallery.unavailable":
		"La galeria no està disponible en aquesta versió de l'app.",
	"gallery.error": "No s'han pogut llegir les teves fotos i vídeos.",
	"gallery.byDay": "Dies",
	"gallery.byMonth": "Mesos",
	"gallery.byYear": "Anys",
	"gallery.videoError": "Aquest vídeo no es pot reproduir.",
	"gallery.close": "Tanca",
	"gallery.loadError":
		"No s'ha pogut obtenir aquest fitxer del recurs compartit.",

	// choosing files for another app
	"picker.title": "Tria un fitxer",
	"picker.titleMany": "Tria fitxers",
	"picker.done": "Fet ({n})",

	// auto upload to a network share
	"backup.section": "Pujada automàtica",
	"backup.row": "Pujada automàtica a un recurs de xarxa",
	"backup.rowHint":
		"Mou les fotos i vídeos antics de les carpetes que triïs a una carpeta d'un recurs de xarxa, segons un horari.",
	"backup.rowNoShares":
		"Afegeix primer un recurs de xarxa (el xip + de la pestanya Fitxers). Després podràs vincular carpetes aquí.",
	"backup.rowOn": "{day} a les {time} · {n} vinculades",
	"backup.title": "Pujada automàtica",
	"backup.intro":
		"Les fotos i vídeos de les carpetes vinculades amb més antiguitat que el temps indicat es mouen al recurs: es pugen, es comproven i s'esborren del telèfon. La Galeria mostra cada parella vinculada com una sola galeria.",
	"backup.enable": "Activa la pujada automàtica",
	"backup.enableNeedsLink": "Vincula abans almenys una carpeta.",
	"backup.linked": "Carpetes vinculades",
	"backup.noLinked": "Encara no hi ha carpetes vinculades.",
	"backup.link": "Vincula una carpeta",
	"backup.unlink": "Desvincula",
	"backup.unlinkBody": "«{name}» deixarà de pujar-se. No s'esborra res.",
	"backup.schedule": "Horari",
	"backup.day": "Dia",
	"backup.time": "Hora",
	"backup.minAge": "Només fitxers de més de (hores)",
	"backup.minAgeHint":
		"Els fitxers més recents es queden al telèfon fins que arribin a aquesta antiguitat.",
	"backup.network": "Xarxa",
	"backup.cellular": "Usa també dades mòbils",
	"backup.cellularHint": "Desactivat: només funciona amb Wi-Fi.",
	"backup.status": "Última execució",
	"backup.never": "Encara no s'ha executat.",
	"backup.lastRun": "{when}: {n} moguts, {failed} amb error",
	"backup.running": "S'està executant…",
	"backup.queued":
		"Esperant per començar (necessita la xarxa que has permès)…",
	"backup.runNow": "Executa ara",
	"backup.runNowHint":
		"S'executa una vegada, tan bon punt la xarxa ho permeti.",
	"backup.next": "Propera execució: {when}",
	"backup.noAccess":
		"Necessita «Accés a tots els fitxers» per esborrar les còpies del telèfon. Permet-ho als ajustos del telèfon.",
	"backup.errorMsg": "Problema: {detail}",
	"backup.stopped":
		"L'última execució es va aturar abans d'acabar; continuarà la propera vegada.",
	"backup.pickLocal": "Tria una carpeta del telèfon",
	"backup.pickRemote": "Tria una carpeta del recurs",
	"backup.pickRemoteUse": "Usa aquesta carpeta",
	"backup.pickShares": "Recursos de xarxa",
	"backup.pickEmpty": "No hi ha carpetes aquí.",
	"backup.pickError": "No es pot llegir aquesta carpeta.",
	"backup.noGalleries": "No s'han trobat galeries al telèfon.",
	"backup.notificationTitle": "Pujada automàtica",
	"backup.notificationText": "Movent fotos i vídeos al recurs de xarxa",

	// sd card
	"sd.title": "Permet l'accés a la targeta SD",
	"sd.body":
		"Android només deixa que les apps canviïn fitxers d'una targeta SD quan ho permets. A la pantalla següent tria la carpeta principal de la targeta SD i toca «Utilitza aquesta carpeta». Només ho hauràs de fer una vegada.",
	"sd.choose": "Tria la carpeta",
	"sd.wrong":
		"Aquesta no és la carpeta principal de la targeta SD. Torna-ho a provar i tria el nivell superior.",

	// sorting
	"sort.button": "Ordena",
	"sort.title": "Ordena els fitxers",
	"sort.by": "Ordena per",
	"sort.order": "Ordre",
	"sort.name": "Nom",
	"sort.date": "Data de modificació",
	"sort.size": "Mida",
	"sort.nameAsc": "De la A a la Z",
	"sort.nameDesc": "De la Z a la A",
	"sort.dateAsc": "Més antics primer",
	"sort.dateDesc": "Més recents primer",
	"sort.sizeAsc": "Més petits primer",
	"sort.sizeDesc": "Més grans primer",

	// quick places
	"place.internal": "Emmagatzematge intern",
	"place.sd": "Targeta SD",
	"place.downloads": "Baixades",
	"place.camera": "Càmera",
	"place.documents": "Documents",
	"place.pictures": "Imatges",
	"place.music": "Música",
	"place.movies": "Pel·lícules",

	// storage
	"storage.device": "Emmagatzematge del dispositiu",
	"storage.usedOf": "{used} utilitzats de {total}",
	"storage.free": "{free} lliures",
	"storage.unavailable": "No s'han pogut llegir les dades d'emmagatzematge.",
	"storage.analyze": "Analitza",
	"storage.analyzeHint":
		"Analitza els teus fitxers per veure què ocupa espai. Pot trigar una estona en un telèfon ple.",
	"storage.again": "Analitza de nou",
	"storage.stop": "Atura",
	"storage.scanning": "Analitzant… {files} fitxers · {size}",
	"storage.stopped":
		"Anàlisi aturada, així que aquestes xifres són parcials.",
	"storage.scanned": "{files} fitxers · {size}",
	"storage.byType": "Per tipus",
	"storage.byFolder": "Carpetes més grans",
	"storage.rootFiles": "Fitxers solts",
	"storage.skipped": "Algunes carpetes no s'han pogut llegir i s'han omès.",
	"storage.note":
		"Només es compta el que aquesta app pot llegir, així que les xifres poden diferir de les del sistema.",
	"kind.image": "Imatges",
	"kind.video": "Vídeos",
	"kind.audio": "Àudio",
	"kind.document": "Documents",
	"kind.archive": "Fitxers comprimits",
	"kind.apk": "Apps",
	"kind.other": "Altres",

	// settings
	"settings.title": "Ajustos",
	"settings.language": "Idioma",
	"settings.languageHint":
		"«Predeterminat del sistema» segueix l'idioma del teu telèfon, i fa servir l'anglès si el teu idioma no està disponible.",
	"settings.languageSystem": "Predeterminat del sistema",
	"settings.files": "Fitxers",
	"settings.showHidden": "Mostra els fitxers i les galeries ocults",
	"settings.showHiddenHint":
		"Fitxers i carpetes el nom dels quals comença amb un punt, i galeries que has amagat mantenint-les premudes a la Galeria.",
	"settings.haptics": "Vibració",
	"settings.hapticsToggle": "Resposta tàctil",
	"settings.hapticsHint": "Vibracions curtes en tocar botons.",
	"settings.hapticsTriggers": "Tria què vibra",
	"settings.hapticsStrength": "Intensitat de la vibració",
	"settings.hapticsStrengthHint":
		"Llisca cap a la dreta per a una vibració més intensa.",
	"haptics.done": "Botó Fet",
	"haptics.settings": "Botó d'ajustes",
	"haptics.tab": "Canviar de pestanya",
	"haptics.folder": "Obrir una carpeta",
	"haptics.up": "Pujar una carpeta",
	"haptics.file": "Obrir un fitxer",
	"haptics.place": "Accessos ràpids (Baixades, Càmera…)",
	"haptics.refresh": "Estirar per actualitzar",
	"haptics.scan": "Botons d'anàlisi (Emmagatzematge)",
	"haptics.action": "Altres botons",
	"haptics.error": "Errors",
	"settings.theme": "Tema",
	"settings.presets": "Predefinits",
	"role.background": "Fons",
	"role.card": "Targetes",
	"role.text": "Text",
	"role.accent": "Contrast / accent",
	"color.custom": "Color personalitzat",
	"color.hue": "To",
	"color.saturation": "Saturació",
	"color.lightness": "Lluminositat",
	"color.hex": "Codi hex",
	"color.apply": "Aplica",
	"settings.themeTransfer": "Compartir temes",
	"settings.exportTheme": "Exportar tema",
	"settings.importTheme": "Importar tema",
	"settings.importHint":
		"Enganxa un tema exportat des d'aquesta app o des de qualsevol app que faci servir els mateixos noms de color: background, card, text i accent.",
	"settings.importInvalid":
		"Aquest no és un tema vàlid. Necessita background, card, text i accent, cadascun com a color #RRGGBB.",
	"settings.importButton": "Importa",
	"preset.navy": "Marí",
	"preset.midnight": "Mitjanit",
	"preset.paper": "Paper",
	"preset.forest": "Bosc",
	"preset.grape": "Raïm",
	"settings.reset": "Restableix",
	"settings.resetHint":
		"Torna l'idioma, els fitxers ocults, la vibració i els colors als seus valors predeterminats. Els teus fitxers no es toquen mai.",
	"settings.resetButton": "Restableix els ajustos",
	"settings.resetTitle": "Vols restablir els ajustos?",
	"settings.resetBody":
		"L'idioma, els fitxers ocults, la vibració i els colors tornen als seus valors predeterminats.",

	// about
	"credits.about": "Quant a",
	"about.tagline": "Explora, cerca i descobreix què ocupa el teu espai.",
	"credits.madeBy": "Feta per {developer}.",
	"credits.icons": "{ionicons} de {ionic}.",
	"credits.kofi": "Si algun dia et ve de gust, tinc un Ko-fi!",
};
