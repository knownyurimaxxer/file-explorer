import type { Messages } from "./en";

export const pt: Messages = {
	// shared
	"common.cancel": "Cancelar",
	"common.continue": "Continuar",
	"common.done": "Concluído",
	"common.close": "Fechar",

	// tabs
	"tab.files": "Ficheiros",
	"tab.storage": "Armazenamento",

	// files
	"files.search": "Pesquisar nesta pasta",
	"files.searching": "A pesquisar…",
	"files.found": "{n} encontrados",
	"files.foundMore":
		"A mostrar os primeiros {n}. Tenta uma pesquisa mais específica.",
	"files.noMatch": "Não foi encontrado nada.",
	"files.empty": "Esta pasta está vazia.",
	"files.loading": "A carregar…",
	"files.unreadable": "Não é possível ler esta pasta.",
	"files.accessBanner":
		"Para explorar o teu armazenamento, a app precisa de «Acesso a todos os ficheiros». Toca para permitir.",
	"files.accessHint":
		"Faltam ficheiros? Verifica se «Acesso a todos os ficheiros» está permitido para esta app.",
	"files.accessButton": "Permitir acesso",
	"files.up": "Subir um nível",
	"files.clearSearch": "Limpar pesquisa",
	"files.folder": "Pasta",
	"files.openFailedTitle": "Não foi possível abrir o ficheiro",
	"files.noApp":
		"Nenhuma app deste telemóvel consegue abrir este tipo de ficheiro.",
	"files.openError": "Algo correu mal ao abri-lo.",

	// selecting
	"select.count": "{n} selecionados",
	"select.cancel": "Cancelar seleção",
	"select.all": "Selecionar tudo",

	// actions
	"action.copy": "Copiar",
	"action.move": "Mover",
	"action.delete": "Eliminar",
	"clip.copy": "Copiar: {n}",
	"clip.move": "Mover: {n}",
	"clip.paste": "Colar aqui",

	// delete
	"delete.title": "Eliminar definitivamente?",
	"delete.body":
		"Selecionados: {n}. Serão eliminados de forma permanente e não poderão ser recuperados.",

	// working
	"op.copying": "A copiar…",
	"op.moving": "A mover…",
	"op.deleting": "A eliminar…",
	"op.progress": "{done} de {total}",
	"op.stop": "Parar",
	"op.problems": "Concluído, com problemas",
	"op.stopped": "Parado",
	"op.completed": "Concluídos: {n}",
	"op.notDone": "Não foi possível:",
	"op.more": "…e mais {n}",
	"op.cantTitle": "Não é possível",

	// problems
	"op.needWrite":
		"Para copiar, mover ou eliminar ficheiros, permite que a app aceda ao teu armazenamento.",
	"op.err.itself": "Uma pasta não pode ficar dentro de si mesma.",
	"op.err.sd": "Sem acesso ao cartão SD.",
	"op.err.other": "Algo correu mal.",

	// new folder
	"folder.new": "Nova pasta",
	"folder.namePlaceholder": "Nome da pasta",
	"folder.create": "Criar",
	"folder.err.empty": "Escreva um nome para a pasta.",
	"folder.err.invalid": "Esse nome não é válido. Não pode conter «/».",
	"folder.err.exists":
		"Já existe um ficheiro ou uma pasta com esse nome aqui.",
	"folder.err.failed": "Não foi possível criar a pasta.",

	// network shares
	"files.remoteError": "Não é possível aceder a esta partilha.",
	"files.opening": "A abrir {name}…",
	"share.add": "Adicionar partilha",
	"share.edit": "Editar partilha",
	"share.remove": "Remover partilha",
	"share.removeBody":
		"«{name}» será removida desta app. Nada é apagado no servidor.",
	"share.name": "Nome",
	"share.namePlaceholder": "O meu NAS",
	"share.protocol": "Tipo",
	"share.host": "Endereço do servidor",
	"share.hostPlaceholder": "192.168.1.10 ou nas.local",
	"share.port": "Porta",
	"share.shareName": "Pasta partilhada",
	"share.shareNamePlaceholder": "Nome da partilha no servidor",
	"share.root": "Pasta inicial (opcional)",
	"share.user": "Utilizador",
	"share.userHint": "Deixe vazio para acesso de convidado ou anónimo.",
	"share.password": "Palavra-passe",
	"share.test": "Testar ligação",
	"share.testing": "A testar…",
	"share.testOk": "Ligado.",
	"share.testFail": "Não foi possível ligar. {detail}",
	"share.save": "Guardar",
	"share.err.name": "Dê um nome à partilha.",
	"share.err.host": "Escreva o endereço do servidor.",
	"share.err.port": "A porta deve ser um número de 1 a 65535.",
	"share.err.share": "Escreva o nome da pasta partilhada.",
	"share.err.save": "Não foi possível guardar a partilha.",
	"share.unavailable":
		"As partilhas de rede não estão disponíveis nesta versão da app.",

	// gallery
	"tab.gallery": "Galeria",
	"gallery.camera": "Câmara",
	"gallery.count": "{n} itens",
	"gallery.hide": "Ocultar esta galeria",
	"gallery.unhide": "Mostrar esta galeria novamente",
	"gallery.empty": "Não foram encontradas fotografias nem vídeos.",
	"gallery.allHidden":
		"Todas as galerias estão ocultas. Ative «Mostrar ficheiros e galerias ocultos» nas definições para as ver.",
	"gallery.unavailable": "A galeria não está disponível nesta versão da app.",
	"gallery.error": "Não foi possível ler as suas fotografias e vídeos.",
	"gallery.byDay": "Dias",
	"gallery.byMonth": "Meses",
	"gallery.byYear": "Anos",
	"gallery.videoError": "Não é possível reproduzir este vídeo.",
	"gallery.close": "Fechar",
	"gallery.loadError": "Não foi possível obter este ficheiro da partilha.",

	// choosing files for another app
	"picker.title": "Escolha um ficheiro",
	"picker.titleMany": "Escolha ficheiros",
	"picker.done": "Concluído ({n})",

	// auto upload to a network share
	"backup.section": "Envio automático",
	"backup.row": "Envio automático para uma partilha de rede",
	"backup.rowHint":
		"Move as fotografias e vídeos antigos das pastas que escolher para uma pasta de uma partilha de rede, segundo um horário.",
	"backup.rowNoShares":
		"Adicione primeiro uma partilha de rede (o chip + do separador Ficheiros). Depois poderá associar pastas aqui.",
	"backup.rowOn": "{day} às {time} · {n} associadas",
	"backup.title": "Envio automático",
	"backup.intro":
		"As fotografias e vídeos das pastas associadas mais antigos do que o tempo definido são movidos para a partilha: enviados, verificados e depois apagados do telemóvel. A Galeria mostra cada par associado como uma só galeria.",
	"backup.enable": "Ativar o envio automático",
	"backup.enableNeedsLink": "Associe primeiro pelo menos uma pasta.",
	"backup.linked": "Pastas associadas",
	"backup.noLinked": "Ainda não há pastas associadas.",
	"backup.link": "Associar uma pasta",
	"backup.unlink": "Desassociar",
	"backup.unlinkBody": "«{name}» deixará de ser enviada. Nada é apagado.",
	"backup.schedule": "Horário",
	"backup.day": "Dia",
	"backup.time": "Hora",
	"backup.minAge": "Só ficheiros com mais de (horas)",
	"backup.minAgeHint":
		"Os ficheiros mais recentes ficam no telemóvel até atingirem esta idade.",
	"backup.network": "Rede",
	"backup.cellular": "Usar também dados móveis",
	"backup.cellularHint": "Desativado: só funciona com Wi-Fi.",
	"backup.status": "Última execução",
	"backup.never": "Ainda não foi executado.",
	"backup.lastRun": "{when}: {n} movidos, {failed} com erro",
	"backup.running": "A executar agora…",
	"backup.queued": "À espera para começar (precisa da rede que permitiu)…",
	"backup.runNow": "Executar agora",
	"backup.runNowHint": "Executa uma vez, assim que a rede o permitir.",
	"backup.next": "Próxima execução: {when}",
	"backup.noAccess":
		"Precisa de «Acesso a todos os ficheiros» para apagar as cópias do telemóvel. Permita-o nas definições do telemóvel.",
	"backup.errorMsg": "Problema: {detail}",
	"backup.stopped":
		"A última execução foi interrompida antes do fim; continua da próxima vez.",
	"backup.pickLocal": "Escolha uma pasta do telemóvel",
	"backup.pickRemote": "Escolha uma pasta da partilha",
	"backup.pickRemoteUse": "Usar esta pasta",
	"backup.pickShares": "Partilhas de rede",
	"backup.pickEmpty": "Não há pastas aqui.",
	"backup.pickError": "Não é possível ler esta pasta.",
	"backup.noGalleries": "Não foram encontradas galerias no telemóvel.",
	"backup.notificationTitle": "Envio automático",
	"backup.notificationText":
		"A mover fotografias e vídeos para a partilha de rede",

	// sd card
	"sd.title": "Permitir o acesso ao cartão SD",
	"sd.body":
		"O Android só deixa as apps alterar ficheiros de um cartão SD depois de o permitires. No ecrã seguinte, escolhe a pasta principal do cartão SD e toca em «Usar esta pasta». Só precisas de o fazer uma vez.",
	"sd.choose": "Escolher pasta",
	"sd.wrong":
		"Essa não é a pasta principal do cartão SD. Tenta novamente e escolhe o nível superior.",

	// sorting
	"sort.button": "Ordenar",
	"sort.title": "Ordenar ficheiros",
	"sort.by": "Ordenar por",
	"sort.order": "Ordem",
	"sort.name": "Nome",
	"sort.date": "Data de modificação",
	"sort.size": "Tamanho",
	"sort.nameAsc": "De A a Z",
	"sort.nameDesc": "De Z a A",
	"sort.dateAsc": "Mais antigos primeiro",
	"sort.dateDesc": "Mais recentes primeiro",
	"sort.sizeAsc": "Mais pequenos primeiro",
	"sort.sizeDesc": "Mais grandes primeiro",

	// quick places
	"place.internal": "Armazenamento interno",
	"place.sd": "Cartão SD",
	"place.downloads": "Transferências",
	"place.camera": "Câmara",
	"place.documents": "Documentos",
	"place.pictures": "Imagens",
	"place.music": "Música",
	"place.movies": "Filmes",

	// storage
	"storage.device": "Armazenamento do dispositivo",
	"storage.usedOf": "{used} usados de {total}",
	"storage.free": "{free} livres",
	"storage.unavailable": "Não foi possível ler os dados de armazenamento.",
	"storage.analyze": "Analisar",
	"storage.analyzeHint":
		"Analisa os teus ficheiros para veres o que ocupa espaço. Pode demorar um pouco num telemóvel cheio.",
	"storage.again": "Analisar novamente",
	"storage.stop": "Parar",
	"storage.scanning": "A analisar… {files} ficheiros · {size}",
	"storage.stopped":
		"Análise interrompida, por isso estes valores são parciais.",
	"storage.scanned": "{files} ficheiros · {size}",
	"storage.byType": "Por tipo",
	"storage.byFolder": "Pastas maiores",
	"storage.rootFiles": "Ficheiros soltos",
	"storage.skipped":
		"Algumas pastas não puderam ser lidas e foram ignoradas.",
	"storage.note":
		"Só é contado o que esta app tem permissão para ler, por isso os valores podem diferir dos do sistema.",
	"kind.image": "Imagens",
	"kind.video": "Vídeos",
	"kind.audio": "Áudio",
	"kind.document": "Documentos",
	"kind.archive": "Arquivos comprimidos",
	"kind.apk": "Apps",
	"kind.other": "Outros",

	// settings
	"settings.title": "Definições",
	"settings.language": "Idioma",
	"settings.languageHint":
		"“Predefinição do sistema” segue o idioma do teu telemóvel e usa inglês se o teu idioma não estiver disponível.",
	"settings.languageSystem": "Predefinição do sistema",
	"settings.files": "Ficheiros",
	"settings.showHidden": "Mostrar ficheiros e galerias ocultos",
	"settings.showHiddenHint":
		"Ficheiros e pastas cujo nome começa com um ponto, e galerias que ocultou ao manter premidas na Galeria.",
	"settings.haptics": "Vibração",
	"settings.hapticsToggle": "Resposta háptica",
	"settings.hapticsHint": "Vibrações curtas ao tocar em botões.",
	"settings.hapticsTriggers": "Escolhe o que vibra",
	"settings.hapticsStrength": "Intensidade da vibração",
	"settings.hapticsStrengthHint":
		"Deslize para a direita para uma vibração mais intensa.",
	"haptics.done": "Botão Concluído",
	"haptics.settings": "Botão de definições",
	"haptics.tab": "Mudar de separador",
	"haptics.folder": "Abrir uma pasta",
	"haptics.up": "Subir uma pasta",
	"haptics.file": "Abrir um ficheiro",
	"haptics.place": "Acessos rápidos (Transferências, Câmara…)",
	"haptics.refresh": "Puxar para atualizar",
	"haptics.scan": "Botões de análise (Armazenamento)",
	"haptics.action": "Outros botões",
	"haptics.error": "Erros",
	"settings.theme": "Tema",
	"settings.presets": "Predefinições",
	"role.background": "Fundo",
	"role.card": "Cartões",
	"role.text": "Texto",
	"role.accent": "Contraste / destaque",
	"color.custom": "Cor personalizada",
	"color.hue": "Matiz",
	"color.saturation": "Saturação",
	"color.lightness": "Luminosidade",
	"color.hex": "Código hex",
	"color.apply": "Aplicar",
	"settings.themeTransfer": "Compartilhar temas",
	"settings.exportTheme": "Exportar tema",
	"settings.importTheme": "Importar tema",
	"settings.importHint":
		"Cole um tema exportado deste app ou de qualquer app que use os mesmos nomes de cor: background, card, text e accent.",
	"settings.importInvalid":
		"Esse não é um tema válido. Ele precisa de background, card, text e accent, cada um como uma cor #RRGGBB.",
	"settings.importButton": "Importar",
	"preset.navy": "Marinho",
	"preset.midnight": "Meia-noite",
	"preset.paper": "Papel",
	"preset.forest": "Floresta",
	"preset.grape": "Uva",
	"settings.reset": "Repor",
	"settings.resetHint":
		"Repõe o idioma, os ficheiros ocultos, a vibração e as cores nos valores predefinidos. Os teus ficheiros nunca são tocados.",
	"settings.resetButton": "Repor definições",
	"settings.resetTitle": "Repor definições?",
	"settings.resetBody":
		"O idioma, os ficheiros ocultos, a vibração e as cores voltam aos valores predefinidos.",

	// about
	"credits.about": "Sobre",
	"about.tagline": "Explora, pesquisa e descobre o que ocupa o teu espaço.",
	"credits.madeBy": "Feito por {developer}.",
	"credits.icons": "{ionicons} de {ionic}.",
	"credits.kofi": "Se um dia te apetecer, tenho um Ko-fi!",
};
