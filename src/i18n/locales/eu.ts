import type { Messages } from "./en";

export const eu: Messages = {
	// shared
	"common.cancel": "Utzi",
	"common.continue": "Jarraitu",
	"common.done": "Eginda",
	"common.close": "Itxi",

	// tabs
	"tab.files": "Fitxategiak",
	"tab.storage": "Biltegiratzea",

	// files
	"files.search": "Bilatu karpeta honetan",
	"files.searching": "Bilatzen…",
	"files.found": "{n} aurkitu dira",
	"files.foundMore":
		"Lehenengo {n} erakusten dira. Saiatu bilaketa zehatzago batekin.",
	"files.noMatch": "Ez da ezer aurkitu.",
	"files.empty": "Karpeta hau hutsik dago.",
	"files.loading": "Kargatzen…",
	"files.unreadable": "Ezin da karpeta hau irakurri.",
	"files.accessBanner":
		"Zure biltegiratzea arakatzeko, aplikazioak «Fitxategi guztietarako sarbidea» behar du. Ukitu baimentzeko.",
	"files.accessHint":
		"Fitxategiak falta dira? Egiaztatu «Fitxategi guztietarako sarbidea» baimenduta dagoela aplikazio honentzat.",
	"files.accessButton": "Baimendu sarbidea",
	"files.up": "Igo maila bat",
	"files.clearSearch": "Garbitu bilaketa",
	"files.folder": "Karpeta",
	"files.openFailedTitle": "Ezin izan da fitxategia ireki",
	"files.noApp":
		"Telefono honetako aplikazio batek ere ezin du fitxategi mota hau ireki.",
	"files.openError": "Zerbait gaizki atera da irekitzean.",

	// selecting
	"select.count": "{n} hautatuta",
	"select.cancel": "Utzi hautapena",
	"select.all": "Hautatu dena",

	// actions
	"action.copy": "Kopiatu",
	"action.move": "Mugitu",
	"action.delete": "Ezabatu",
	"clip.copy": "Kopiatu: {n}",
	"clip.move": "Mugitu: {n}",
	"clip.paste": "Itsatsi hemen",

	// delete
	"delete.title": "Betiko ezabatu?",
	"delete.body":
		"Hautatuta: {n}. Betiko ezabatuko dira eta ezin izango dira berreskuratu.",

	// working
	"op.copying": "Kopiatzen…",
	"op.moving": "Mugitzen…",
	"op.deleting": "Ezabatzen…",
	"op.progress": "{done} / {total}",
	"op.stop": "Gelditu",
	"op.problems": "Amaituta, arazoekin",
	"op.stopped": "Geldituta",
	"op.completed": "Eginda: {n}",
	"op.notDone": "Ezin izan da:",
	"op.more": "…eta beste {n}",
	"op.cantTitle": "Ezin da egin",

	// problems
	"op.needWrite":
		"Fitxategiak kopiatzeko, mugitzeko edo ezabatzeko, eman aplikazioari zure biltegiratzera sartzeko baimena.",
	"op.err.itself": "Karpeta bat ezin da bere barruan sartu.",
	"op.err.sd": "Ez dago SD txartelera sartzeko baimenik.",
	"op.err.other": "Zerbait gaizki atera da.",

	// new folder
	"folder.new": "Karpeta berria",
	"folder.namePlaceholder": "Karpetaren izena",
	"folder.create": "Sortu",
	"folder.err.empty": "Idatzi karpetaren izena.",
	"folder.err.invalid": "Izen hori ez da baliozkoa. Ezin du «/» izan.",
	"folder.err.exists":
		"Hemen badago izen hori duen fitxategi edo karpeta bat.",
	"folder.err.failed": "Ezin izan da karpeta sortu.",

	// network shares
	"files.remoteError": "Ezin da partekatutako baliabide honetara sartu.",
	"files.opening": "{name} irekitzen…",
	"share.add": "Gehitu partekatutako baliabidea",
	"share.edit": "Editatu partekatutako baliabidea",
	"share.remove": "Kendu partekatutako baliabidea",
	"share.removeBody":
		"«{name}» aplikazio honetatik kenduko da. Zerbitzarian ez da ezer ezabatzen.",
	"share.name": "Izena",
	"share.namePlaceholder": "Nire NAS",
	"share.protocol": "Mota",
	"share.host": "Zerbitzariaren helbidea",
	"share.hostPlaceholder": "192.168.1.10 edo nas.local",
	"share.port": "Ataka",
	"share.shareName": "Partekatutako karpeta",
	"share.shareNamePlaceholder": "Baliabidearen izena zerbitzarian",
	"share.root": "Hasierako karpeta (aukerakoa)",
	"share.user": "Erabiltzailea",
	"share.userHint": "Utzi hutsik gonbidatu edo anonimo gisa sartzeko.",
	"share.password": "Pasahitza",
	"share.test": "Probatu konexioa",
	"share.testing": "Probatzen…",
	"share.testOk": "Konektatuta.",
	"share.testFail": "Ezin izan da konektatu. {detail}",
	"share.save": "Gorde",
	"share.err.name": "Jarri izena baliabideari.",
	"share.err.host": "Idatzi zerbitzariaren helbidea.",
	"share.err.port": "Atakak 1etik 65535erako zenbakia izan behar du.",
	"share.err.share": "Idatzi partekatutako karpetaren izena.",
	"share.err.save": "Ezin izan da baliabidea gorde.",
	"share.unavailable":
		"Sareko baliabideak ez daude erabilgarri aplikazioaren bertsio honetan.",

	// gallery
	"tab.gallery": "Galeria",
	"gallery.camera": "Kamera",
	"gallery.count": "{n} elementu",
	"gallery.hide": "Ezkutatu galeria hau",
	"gallery.unhide": "Erakutsi galeria hau berriro",
	"gallery.empty": "Ez da argazkirik edo bideorik aurkitu.",
	"gallery.allHidden":
		"Galeria guztiak ezkutuan daude. Aktibatu ezarpenetan «Erakutsi ezkutuko fitxategiak eta galeriak» ikusteko.",
	"gallery.unavailable":
		"Galeria ez dago erabilgarri aplikazioaren bertsio honetan.",
	"gallery.error": "Ezin izan dira zure argazkiak eta bideoak irakurri.",
	"gallery.byDay": "Egunak",
	"gallery.byMonth": "Hilabeteak",
	"gallery.byYear": "Urteak",
	"gallery.videoError": "Bideo hau ezin da erreproduzitu.",
	"gallery.close": "Itxi",
	"gallery.loadError":
		"Ezin izan da fitxategi hau partekatutako baliabidetik lortu.",

	// choosing files for another app
	"picker.title": "Aukeratu fitxategi bat",
	"picker.titleMany": "Aukeratu fitxategiak",
	"picker.done": "Eginda ({n})",

	// auto upload to a network share
	"backup.section": "Karga automatikoa",
	"backup.row": "Karga automatikoa sareko baliabide batera",
	"backup.rowHint":
		"Aukeratzen dituzun karpetetako argazki eta bideo zaharrak sareko baliabide bateko karpeta batera mugitzen ditu, ordutegi batean.",
	"backup.rowNoShares":
		"Gehitu lehenik sareko baliabide bat (Fitxategiak fitxako + txipa). Gero karpetak lotu ahal izango dituzu hemen.",
	"backup.rowOn": "{day}, {time} · {n} lotuta",
	"backup.title": "Karga automatikoa",
	"backup.intro":
		"Lotutako karpetetan ezarritako denbora baino zaharragoak diren argazkiak eta bideoak baliabidera mugitzen dira: igo, egiaztatu eta telefonotik ezabatzen dira. Galeriak lotutako bikote bakoitza galeria bakar gisa erakusten du.",
	"backup.enable": "Aktibatu karga automatikoa",
	"backup.enableNeedsLink": "Lotu gutxienez karpeta bat lehenik.",
	"backup.linked": "Lotutako karpetak",
	"backup.noLinked": "Oraindik ez dago karpetarik lotuta.",
	"backup.link": "Lotu karpeta bat",
	"backup.unlink": "Askatu",
	"backup.unlinkBody": "«{name}» ez da gehiago igoko. Ez da ezer ezabatzen.",
	"backup.schedule": "Ordutegia",
	"backup.day": "Eguna",
	"backup.time": "Ordua",
	"backup.minAge": "Hau baino zaharragoak diren fitxategiak soilik (orduak)",
	"backup.minAgeHint":
		"Fitxategi berriagoak telefonoan geratzen dira adin hori izan arte.",
	"backup.network": "Sarea",
	"backup.cellular": "Erabili datu mugikorrak ere",
	"backup.cellularHint": "Desaktibatuta: Wi-Fi bidez soilik dabil.",
	"backup.status": "Azken exekuzioa",
	"backup.never": "Oraindik ez da exekutatu.",
	"backup.lastRun": "{when}: {n} mugituta, {failed} huts",
	"backup.running": "Orain exekutatzen…",
	"backup.queued": "Hasteko zain (baimendu duzun sarea behar du)…",
	"backup.runNow": "Exekutatu orain",
	"backup.runNowHint":
		"Behin exekutatzen da, sareak uzten duen bezain laster.",
	"backup.next": "Hurrengo exekuzioa: {when}",
	"backup.noAccess":
		"«Fitxategi guztietarako sarbidea» behar du telefonoko kopiak ezabatzeko. Baimendu telefonoaren ezarpenetan.",
	"backup.errorMsg": "Arazoa: {detail}",
	"backup.stopped":
		"Azken exekuzioa amaitu aurretik gelditu zen; hurrengoan jarraituko du.",
	"backup.pickLocal": "Aukeratu telefonoko karpeta bat",
	"backup.pickRemote": "Aukeratu baliabideko karpeta bat",
	"backup.pickRemoteUse": "Erabili karpeta hau",
	"backup.pickShares": "Sareko baliabideak",
	"backup.pickEmpty": "Ez dago karpetarik hemen.",
	"backup.pickError": "Ezin da karpeta hau irakurri.",
	"backup.noGalleries": "Ez da galeriarik aurkitu telefonoan.",
	"backup.notificationTitle": "Karga automatikoa",
	"backup.notificationText":
		"Argazkiak eta bideoak sareko baliabidera mugitzen",

	// sd card
	"sd.title": "Eman SD txartelera sartzeko baimena",
	"sd.body":
		"Androidek SD txartel bateko fitxategiak aldatzeko aukera ematen die aplikazioei baimena eman ondoren soilik. Hurrengo pantailan, aukeratu SD txartelaren karpeta nagusia eta sakatu «Erabili karpeta hau». Behin bakarrik egin beharko duzu.",
	"sd.choose": "Aukeratu karpeta",
	"sd.wrong":
		"Hori ez da SD txartelaren karpeta nagusia. Saiatu berriro eta aukeratu goiko maila.",

	// sorting
	"sort.button": "Ordenatu",
	"sort.title": "Ordenatu fitxategiak",
	"sort.by": "Ordenatzeko irizpidea",
	"sort.order": "Ordena",
	"sort.name": "Izena",
	"sort.date": "Aldatze-data",
	"sort.size": "Tamaina",
	"sort.nameAsc": "A-tik Z-ra",
	"sort.nameDesc": "Z-tik A-ra",
	"sort.dateAsc": "Zaharrenak lehenengo",
	"sort.dateDesc": "Berrienak lehenengo",
	"sort.sizeAsc": "Txikienak lehenengo",
	"sort.sizeDesc": "Handienak lehenengo",

	// quick places
	"place.internal": "Barne biltegiratzea",
	"place.sd": "SD txartela",
	"place.downloads": "Deskargak",
	"place.camera": "Kamera",
	"place.documents": "Dokumentuak",
	"place.pictures": "Irudiak",
	"place.music": "Musika",
	"place.movies": "Filmak",

	// storage
	"storage.device": "Gailuaren biltegiratzea",
	"storage.usedOf": "{total}(e)tik {used} erabilita",
	"storage.free": "{free} libre",
	"storage.unavailable": "Ezin izan dira biltegiratzearen datuak irakurri.",
	"storage.analyze": "Aztertu",
	"storage.analyzeHint":
		"Aztertu zure fitxategiak zerk hartzen duen lekua ikusteko. Denbora pixka bat behar dezake telefonoa beteta badago.",
	"storage.again": "Aztertu berriro",
	"storage.stop": "Gelditu",
	"storage.scanning": "Aztertzen… {files} fitxategi · {size}",
	"storage.stopped":
		"Azterketa gelditu da, beraz zifra hauek partzialak dira.",
	"storage.scanned": "{files} fitxategi · {size}",
	"storage.byType": "Motaren arabera",
	"storage.byFolder": "Karpeta handienak",
	"storage.rootFiles": "Fitxategi solteak",
	"storage.skipped":
		"Karpeta batzuk ezin izan dira irakurri eta saltatu egin dira.",
	"storage.note":
		"Aplikazio honek irakur dezakeena soilik kontatzen da, beraz zifrak sistemarenekin ez datoz bat izan daitezke.",
	"kind.image": "Irudiak",
	"kind.video": "Bideoak",
	"kind.audio": "Audioa",
	"kind.document": "Dokumentuak",
	"kind.archive": "Fitxategi konprimituak",
	"kind.apk": "Aplikazioak",
	"kind.other": "Besteak",

	// settings
	"settings.title": "Ezarpenak",
	"settings.language": "Hizkuntza",
	"settings.languageHint":
		"“Sistemaren lehenetsia” zure telefonoaren hizkuntza jarraitzen du, eta ingelesa erabiltzen du zure hizkuntza erabilgarri ez badago.",
	"settings.languageSystem": "Sistemaren lehenetsia",
	"settings.files": "Fitxategiak",
	"settings.showHidden": "Erakutsi ezkutuko fitxategiak eta galeriak",
	"settings.showHiddenHint":
		"Izena puntu batekin hasten den fitxategi eta karpetak, eta Galerian luze sakatuta ezkutatu dituzun galeriak.",
	"settings.haptics": "Bibrazioa",
	"settings.hapticsToggle": "Ukipen-erantzuna",
	"settings.hapticsHint": "Bibrazio laburrak botoiak sakatzean.",
	"settings.hapticsTriggers": "Aukeratu zerk egiten duen bibrazioa",
	"settings.hapticsStrength": "Bibrazioaren indarra",
	"settings.hapticsStrengthHint":
		"Irristatu eskuinera bibrazio biziagoa lortzeko.",
	"haptics.done": "Eginda botoia",
	"haptics.settings": "Ezarpenen botoia",
	"haptics.tab": "Fitxa aldatzea",
	"haptics.folder": "Karpeta bat irekitzea",
	"haptics.up": "Karpeta bat igotzea",
	"haptics.file": "Fitxategi bat irekitzea",
	"haptics.place": "Sarbide azkarrak (Deskargak, Kamera…)",
	"haptics.refresh": "Tira eguneratzeko",
	"haptics.scan": "Azterketa-botoiak (Biltegiratzea)",
	"haptics.action": "Beste botoiak",
	"haptics.error": "Erroreak",
	"settings.theme": "Gaia",
	"settings.presets": "Aurrezarpenak",
	"role.background": "Atzeko planoa",
	"role.card": "Txartelak",
	"role.text": "Testua",
	"role.accent": "Kontrastea / azentua",
	"color.custom": "Kolore pertsonalizatua",
	"color.hue": "Tonua",
	"color.saturation": "Saturazioa",
	"color.lightness": "Argitasuna",
	"color.hex": "Hex kodea",
	"color.apply": "Aplikatu",
	"settings.themeTransfer": "Gaiak partekatu",
	"settings.exportTheme": "Esportatu gaia",
	"settings.importTheme": "Inportatu gaia",
	"settings.importHint":
		"Itsatsi aplikazio honetatik edo kolore-izen berdinak erabiltzen dituen edozein aplikaziotatik esportatutako gai bat: background, card, text eta accent.",
	"settings.importInvalid":
		"Hori ez da baliozko gai bat. background, card, text eta accent behar ditu, bakoitza #RRGGBB kolore gisa.",
	"settings.importButton": "Inportatu",
	"preset.navy": "Itsas urdina",
	"preset.midnight": "Gauerdia",
	"preset.paper": "Papera",
	"preset.forest": "Basoa",
	"preset.grape": "Mahatsa",
	"settings.reset": "Berrezarri",
	"settings.resetHint":
		"Hizkuntza, ezkutuko fitxategiak, bibrazioa eta koloreak lehenetsitako balioetara itzultzen ditu. Zure fitxategiei ez zaie inoiz ukitzen.",
	"settings.resetButton": "Berrezarri ezarpenak",
	"settings.resetTitle": "Ezarpenak berrezarri?",
	"settings.resetBody":
		"Hizkuntza, ezkutuko fitxategiak, bibrazioa eta koloreak lehenetsitako balioetara itzultzen dira.",

	// about
	"credits.about": "Honi buruz",
	"about.tagline": "Arakatu, bilatu eta ikusi zerk hartzen duen zure lekua.",
	"credits.madeBy": "{developer}(e)k egina.",
	"credits.icons": "{ionicons} ({ionic}).",
	"credits.kofi": "Noizbait gogoa baduzu, Ko-fi bat daukat!",
};
