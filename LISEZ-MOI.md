# NÛR (نور) — application installable (PWA)

Coran en Warsh ʿan Nâfiʿ, heures de prière, qibla, mémorisation, tajwid, méditation, compteurs de dhikr. Application gratuite, sans abonnement, sans publicité, sans traceur ; les données restent sur l'appareil. Fonctionne hors ligne après le premier chargement.

## Version 1.6.0
- Guide des ablutions et de la prière pas à pas, selon l'école malikite (al-Akhdarî, ar-Risâla, al-Muwaṭṭaʾ ; Muslim 234 et 405).
- Écoute hors ligne : chaque sourate se télécharge (cache « nur-audio ») ; écoute en boucle (verset répété, passage répété) ; enregistrement de sa propre récitation, gardé le temps de la session.
- Révision programmée des versets mémorisés (1, 3, 7, 14, 30, 60, 120 jours).
- Glossaire de 58 termes ; son des lettres par la voix arabe de l'appareil ; lecture de l'écran à voix haute (toujours pour l'enfant, sur option pour l'adulte) ; temps d'écran quotidien de l'enfant fixé par l'adulte ; rappel du vendredi.
- Parcours du nouveau musulman (30 jours, shahâda, grand lavage, Abû Dâwûd 355 et 832, Muslim 121).
- Espace femme : règles malikites (Khalîl, ar-Risâla, al-Akhdarî ; Bukhârî 579) et pause du suivi des prières pendant les règles ou les lochies, gardée sur l'appareil.
- Jeûne (Ramaḍân, jours à rattraper, jeûnes recommandés, Abû Dâwûd 2357) et calculateur de zakât (or 85 g ou argent 595 g, 2,5 % ; FCFA converti en euros à 655,957).
- Traduction intégrale de l'interface et des contenus (leçons, quiz, hadiths, dhikr, guides) en anglais, chinois et arabe : dictionnaires i18n-en.json, i18n-zh.json, i18n-ar.json, gardés hors ligne ; la phonétique passe en transcription internationale hors du français.

## Version 1.5.1
- Notifications de prière et de rappel affichées par le service worker : elles fonctionnent aussi sur Android, application ouverte ou installée et active. Un toucher ouvre l'écran Prière.

## Version 1.5.0
- Langue de l'interface au choix dès le premier écran et dans le profil : français, anglais (États-Unis ou Royaume-Uni), chinois, arabe (de droite à gauche).
- La traduction du Coran suit la langue : anglais, Rowwad Translation Center (QuranEnc.com, english_rwwad) ; chinois, Muhammad Makin (QuranEnc.com, chinese_makin v1.0.0) ; arabe, al-Tafsîr al-Muyassar (complexe du Roi Fahd, via tanzil.net).
- Les leçons, quiz et hadiths restent en français pour l'instant.

## Version 1.4.0
- Traduction française cochable sous chaque verset : Muhammad Hamidullah, QuranEnc.com (french_hameedullah v1.0.0), reproduite sans modification ; affichée sous le verset de Warsh qui se termine au même endroit que le verset de Ḥafṣ (`traduction-fr.json`).
- Récitation en Warsh verset par verset, barre de lecture et lecture guidée ; trois récitateurs (EveryAyah.com) ; correspondance Warsh-Ḥafṣ dans `hafs.json`.
- Hadiths sur chaque prière, vérifiés sur sunnah.com (Muslim 725a, al-Boukhârî 615, 552 et 528, Abû Dâwoud 418, Muslim 656a).
- Qibla : boussole sur téléphone ; sur ordinateur, direction en degrés et méthode du soleil.
- Lieu : recherche de ville dans le monde entier (Open-Meteo), position GPS précise nommée par OpenStreetMap, mise à jour automatique à chaque ouverture ; page Mawaqit de sa mosquée enregistrable.
- Cartes de vœux envoyées par WhatsApp, par lien ou en image.

## Version 1.3.0 : structure de MAARIFA
NÛR reprend la structure fonctionnelle de l'application MAARIFA (version Android 1.55.02, captures du 16 novembre 2026), sans le chat de questions ni l'abonnement, et avec des textes, des visuels et un code propres :
- cinq onglets : Apprendre, Prière, Quotidien, Coran, Plus ;
- Quotidien : salutation et lieu, prochaine prière et décompte, Imsak, Chourouq et Iftar, prières à marquer, « Explorer NÛR » (Cours / Quiz, Tafsir, Khatm), objectifs du jour dans l'ordre verset, dhikr, hadith, Coran, personnalisation de la routine ;
- Prière : qibla, horaires du jour avec alerte par prière, navigation par jour, fiche de chaque prière (rite malikite), recommandations et invocations après la prière, Âyat al-Koursî ;
- Coran : continuer la lecture, progression du khatm, grille des 114 sourates avec leur nom français, recherche, signets ; lecteur verset par verset ou page, paramètres Récitateur et Khatm (arabe, phonétique, taille de police) ;
- Apprendre : thèmes, cours à poursuivre, rubriques avec durée, quiz et fiches ;
- Plus : tafsir du jour, cartes de vœux, dhikr, scanner halal (bêta), événements à venir, qibla ;
- Profil : prénom et lieu, partage, ciel, paramètres, conditions, confidentialité, suppression des données, version et identifiant d'installation ;
- premier lancement : présentation, projection à 21 jours, rappels, prénom, profil, âge, lieu.

## Nouveautés des versions 1.2.0 et 1.2.1
- **Accueil au premier lancement** : présentation en quatre écrans, choix du profil, choix du lieu.
- **Profils** : jusqu'à cinq par appareil. Choix « Homme », « Femme », et sous chacun « Enfant (garçon) » ou « Enfant (fille) ». Un profil enfant demande l'âge (7 ans au moins), l'accord de l'adulte responsable et un code parental. Ce code est ensuite exigé pour quitter le profil enfant, ouvrir ses réglages et déclarer ses paliers.
- **Objectifs du jour** : lecture du jour, verset du jour, dhikr du jour, hadith du jour.
- **Lecture complète du Coran (khatm)** : versets marqués comme lus, progression par sourate, ordre « débutant » (Al-Fâtiha et sourates courtes d'abord) ou ordre du Coran.
- **Mon parcours** : premier palier, Étincelle (Initié), en neuf étapes ; chaque étape comporte quatre leçons, un quiz de cinq questions et des fiches de révision. Les paliers Flamme (Intermédiaire), Lanterne (Disciple) et Étoile (Cheikh Premium) sont annoncés, leur contenu reste à écrire.
- **Phonétique sur tout le Coran** : chaque verset est accompagné de sa phonétique (lecteur, lecture du jour, verset du jour, leçons, méditation). Une case « Lire en arabe seul » la masque. Elle est produite automatiquement à partir du texte Warsh par `translit.js`.
- **Points** : privés, sans classement ni pénalité. La grille tarifaire de la version précédente (`plans.json`) est supprimée.
- Les données d'une installation en version 1.1 sont reprises automatiquement dans un premier profil.

## Affichage
L'application garde la même présentation sur ordinateur et sur téléphone : une colonne de la largeur d'un téléphone, centrée à l'écran. En haut de l'écran, la figure du palier en cours mène à « Mon ciel ».

## Le chemin (depuis la version 2.21.0)
- Une **étape** réunit ses leçons, un acte essentiel (réciter, méditer, aimer ou prier) et un quiz ; elle allume une étoile. Le quiz peut se passer sans avoir suivi les leçons.
- Le **quiz de passage** (dix questions, huit bonnes réponses) ouvre le palier suivant et donne le badge. Il se refait à volonté. La récitation devant un imam reste facultative.
- Le **palier Étoile** suit la Lanterne : huit stations qui recommencent sans fin, et trois actes chaque jour.
- Les **cinq rencontres** proposent un pas court après chaque prière. Aucune série, aucun rappel promis.
- Un acte accompli n'importe où dans l'application est reconnu dans le chemin. Code : `chemin.js` ; contenu : `chemin.json` et `parcours.json`.
- Les **points** ne sont plus affichés. Ceux déjà acquis restent enregistrés (`S.pts`), sans effet.

## Publier (GitHub Pages)
1. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save.
2. L'ancienne adresse, https://teammajlis.github.io/nur/, est publiée ainsi : toute modification fusionnée dans `main` y paraît automatiquement.
3. L'adresse officielle est https://nur-app.org/. Elle a son propre hébergement : après une fusion, vérifier que la version affichée (Profil, en bas de page) est la bonne.
4. L'ancienne adresse doit rester en ligne : la progression de ses utilisateurs est dans leur navigateur, et une redirection les en priverait. Elle les invite à partir seulement quand `img/transfert.svg` existe sur nur-app.org, donc quand cette version sait recevoir leur progression.

## Reprendre NÛR, dans un an ou dans trente
NÛR est un dossier de fichiers, sans serveur, sans base de données et sans étape de fabrication : le déposer sur n'importe quel hébergement en https suffit à le remettre en ligne.

**Publier une version.** Modifier les fichiers ; donner le même numéro à `VERSION` dans `app.js` et dans `sw.js` ; le décrire dans l'historique ci-dessous ; lancer `node outils/controle.js` ; déposer tout le dossier. Sans nouveau numéro, les téléphones gardent les anciens fichiers (`config.json` excepté).

**Ce qui vieillit, et quand le revoir**
- *Tous les cinq ans* : le modèle magnétique de la boussole (`WMM` dans `prayer.js`, prochaine édition fin 2029, ncei.noaa.gov/products/world-magnetic-model). Sans mise à jour, l'écart grandit lentement ; la méthode du soleil reste juste.
- *Chaque année* : la version des traductions publiée par QuranEnc, à reprendre telle quelle. QuranEnc interdit de les modifier : une coquille se signale à l'éditeur, elle ne se corrige pas ici.
- *Si un pays change d'heure légale* : rien à faire, les fuseaux viennent du téléphone. Exception : le Maroc (`marocFaux` dans `app.js`).
- *Avant 2077* : le calendrier musulman est la table officielle jusqu'en novembre 2077, une prévision jusqu'à fin 2106 (`outils/hegire.py` la prolonge).
- *Services extérieurs*, facultatifs : EveryAyah (récitations), OpenStreetMap et Open-Meteo (noms de villes), Mawaqit (lien). Si l'un disparaît, le reste continue ; plus de cent villes sont dans l'application.

**La sauvegarde d'un utilisateur** (« Exporter mes données ») est un fichier JSON lisible : `{ "nur": version, "store": { "v": 2, "active": profil ouvert, "profiles": [{ id, nom, type, age, cree }], "pin": empreinte du code parental, "data": { id du profil : contenu } } }`. Le contenu d'un profil : `settings` (réglages, lieu), `last` et `bookmarks` (dernier verset, signets « sourate:verset », numérotation de Warsh), `hifz` (versets mémorisés), `journal`, `gratitudes`, `intentions`, `carnet` (textes écrits), `tidj` (compteurs), `days` (une entrée par date : prières cochées, rencontres), `khatm` (versets lus), `parcours` et `chemin` (leçons, quiz, étoiles, badges). Dans le navigateur, c'est la clé `nur:v2` ; si elle devenait illisible, une copie intacte est gardée sous `nur:v2:illisible`.

**À transmettre à la personne qui prend la suite**, hors de ce dépôt public : l'accès au compte GitHub, à l'hébergement et au nom de domaine nur-app.org. Aucun mot de passe ne s'écrit ici.

## Contenu du dépôt
- `index.html`, `styles.css`, `app.js` : application.
- `prayer.js` : calcul astronomique des prières et de la qibla.
- `hegire.js` : table du calendrier hégirien, 1400 à 1530 H (fin 2106) : table officielle Umm al-Qourâ jusqu'à 1500 H (novembre 2077), prévision astronomique ensuite. `outils/hegire.py` la vérifie et permet de la prolonger.
- `tafsir/` : sujets quotidiens (`index.json`), textes par mois (`01.json` à `12.json`) et textes liés au calendrier musulman (`hegire.json`).
- `durer.js`, `feuille.css` : ce qui doit durer (merci qui revient, carnet de transmission, feuilles à imprimer, copie en un seul fichier), avec ses propres traductions à la fin de `durer.js`. La copie lit `index.html` et `sw.js` : un fichier ajouté à ces listes y entre de lui-même.
- `transfert.js`, `passage.html`, `passage.js` : transfert de la progression entre deux adresses, sans serveur.
- `sw.js`, `manifest.webmanifest` : mode hors ligne et installation.
- `quran.json` : texte Warsh (KFGQPC, v0.10, 6 214 versets).
- `translit.js` : phonétique automatique du texte Warsh (ou = « ou » français ; â, î, oû = voyelles longues ; forme de pause en fin de verset).
- `phonetique.json` : corrections de phonétique validées par l'imam garant ; vide pour l'instant, la phonétique automatique s'applique partout.
- `parcours.json` : paliers, étapes, leçons et quiz du parcours.
- `chemin.json` : actes essentiels, versets et gestes associés aux étapes, rencontres de prière, palier Étoile.
- `quotidien.json` : dhikr et hadiths du jour, objectifs.
- `contenus.js` : guides de la version 1.6 (ablutions, prière, glossaire, nouveau musulman, espace femme, jeûne, zakât, vendredi), en français.
- `i18n-en.json`, `i18n-zh.json`, `i18n-ar.json` : traductions de tous les textes de l'application (clé = texte français ; les nombres sont notés {0}, {1}…). Une correction de traduction se fait dans ces fichiers.
- `traduction-en.json` (Rowwad, QuranEnc), `traduction-zh.json` (Muhammad Makin, QuranEnc), `tafsir-ar.json` (al-Tafsîr al-Muyassar, tanzil.net) : sens du Coran selon la langue choisie.
- `config.json` : lien de don de l'association (vide tant que le lien n'existe pas ; l'encart « Soutenir NÛR (en construction) » s'affiche alors sans bouton, et il n'apparaît jamais dans un profil enfant).
- `KFGQPC-Warsh-Uthmanic.ttf`, `LICENCE-KFGQPC.txt` : police KFGQPC Warsh (non modifiée) et sa licence.

## Modifier les contenus sans toucher au code
Les leçons, les questions, les dhikr et les hadiths se corrigent directement dans `parcours.json` et `quotidien.json`. Si un texte français change, sa traduction doit être reprise dans les trois fichiers `i18n-*.json` (sinon le texte reste en français dans les autres langues). Après une modification, augmenter le numéro de version dans `sw.js` (`nur-v1.6.0`) pour que les appareils déjà installés reçoivent la mise à jour.

## Sources
- Texte et police : King Fahd Glorious Quran Printing Complex (KFGQPC), via github.com/thetruetruth/quran-data-kfgqpc. Voir `LICENCE-KFGQPC.txt`.
- Hadiths du jour : sens reformulé de dix hadiths des Quarante hadiths d'an-Nawawî (n° 1, 7, 12, 13, 15, 16, 18, 21, 26, 36), numérotation et recueils vérifiés sur sunnah.com/nawawi40.
- Leçons, quiz et formulations du sens des versets : rédigés pour NÛR ; aucun texte n'est repris d'une autre application.
- Tafsir : al-Qourtoubî, *al-Jâmiʿ li-ahkâm al-Qourʾân* ; Ibn Jouzayy, *at-Tashîl li-ʿouloûm at-tanzîl* ; Ibn ʿÂchoûr, *at-Tahrîr wa t-tanwîr*. Extraits repris mot pour mot de l'édition numérique Quranic Universal Library (Tarteel) ; traductions et explications rédigées pour NÛR.

## Points en attente
- Contenus validés par l'imam garant (leçons, quiz, hadiths, dhikr, phonétique) : d'éventuelles corrections de phonétique s'ajoutent dans `phonetique.json`. La phonétique automatique a été comparée aux 105 versets rédigés à la main dans la version 1.1 : 89 versets identiques ; les écarts restants tiennent à des choix de notation ou corrigent l'ancien brouillon. Les particularités de Warsh (hamza adoucie, imâla) y sont rendues de façon simplifiée.
- Relecture, par l'imam garant, du palier Étoile, des rencontres de prière et des actes associés aux étapes (`chemin.json`).
- Traduction française.
- Audio (récitations, lettres, leçons) et accord des ayants droit.
- Lien de don de l'association.
- Notifications d'adhan en arrière-plan (application native).

## Versions 1.7.0 à 2.3.0 (novembre 2026)

- **1.7.0** : couleurs claires, nouveau logo, pastille « mémorisé » sur chaque verset, événements expliqués et sourcés, qibla par ville, scanner retiré.
- **1.8.0** : correctifs de l'audit fonctionnel (date hégirienne, Imsak, Quotidien sur un écran, Plus en grille, Coran en liste, écoles et tariqas, confidentialité réécrite, icônes, grands écrans, export complet).
- **1.9.0** : ambiance selon le moment de la journée, le jour particulier et le profil ; anneau d'astrolabe ; garde-fous d'autonomie.
- **2.0.x** : constellation, 99 noms de Dieu, jeux d'apprentissage, quêtes ; ciel animé et message du moment sur toutes les pages ; dhikr sur 100 extensible ; prières oubliées des jours précédents.
- **2.1.0 et 2.2.0** : pages principales découpées en écrans pleins, un écran par glissement, contenu ajusté à la hauteur du téléphone, transitions entre onglets.
- **2.3.0** : diagnostic technique. Suppression d'une requête vers un fichier inexistant (audio.json), politique de sécurité du contenu, aperçu de partage (Open Graph), raccourcis d'installation, protection des données contre l'effacement automatique du navigateur, écran de secours en cas d'incident, zones tactiles agrandies.
- **2.10.0** : navigation sous le doigt. Historique juste (la flèche Retour et le geste retour du téléphone font la même chose ; entre onglets, l'historique ne garde que le Quotidien et l'onglet ouvert), défilement rendu au téléphone (calage doux et natif au lieu du script qui retenait le pouce), accueil qui ne se reconstruit plus chaque minute, position retrouvée en revenant sur une page, glissement au doigt entre les cinq onglets, transitions liées (API View Transitions, repli animé sur les anciens téléphones).
- **2.11.0** : finitions de vraie application. Toucher natif (pas de flash au toucher, pas de menu d'aperçu, pas de sélection parasite, pas d'actualisation en tirant vers le bas), fenêtres intégrées à NÛR à la place des boîtes du navigateur (confirmations, code parental), lancement instantané depuis le cache et mise à jour en arrière-plan avec le bandeau « Nouvelle version de NÛR prête » au lieu du rechargement forcé, barre d'état du téléphone à la couleur de l'en-tête, écrans de lancement iPhone aux couleurs lapis et or (img/splash), balises og:url et og:image vers teammajlis.github.io/nur.
- **2.12.0** : nouvelle adresse nur-app.org. Aperçu de partage et liens partagés vers nur-app.org ; transfert de la progression depuis l'ancienne adresse par un lien (données placées après le « # », jamais envoyées à un serveur), par copier-coller (icône de l'écran d'accueil sur iPhone) ou par fichier de sauvegarde ; les données reçues sont filtrées et s'ajoutent sans rien remplacer.
- **2.14.0** : défilement vertical fluide. La règle `overscroll-behavior-y: contain` est retirée de `body` (ajoutée en 2.11.0, elle empêchait le doigt et la molette de faire défiler la page depuis Chrome 144) ; la page n'est plus reconstruite quand la barre d'adresse se replie ou que le clavier s'ouvre ; plus d'aimant ni de vibration entre les écrans, qui se dévoilent une seule fois puis restent nets ; reflet des boutons animé sans recalcul de mise en page ; flou retiré des cartes qui défilent. Le glissement entre onglets est inchangé.
- **2.15.0** : thèmes « Sombre » et « Contraste élevé » lisibles sur tous les écrans. Les fonds clairs, textes lapis ou bruns et effets de verre écrits pour le thème clair ont désormais leur équivalent (classe `nuit` posée sur `html`, bloc v2.15 de styles.css) : nuit lapis et or pour l'un, noir, blanc et jaune pour l'autre. Thème clair inchangé, sauf la fiche de chaque prière, où le nombre de rakʿa redevient lisible.
- **2.16.0** : dessins affinés. Illustrations, scènes du moment, motifs, icônes, boussole de la qibla, constellation et cartes de vœux redessinés en traits fins, or sur lapis ; icône de profil sans figure humaine ; les dessins déjà installés sur un téléphone sont renouvelés à la mise à jour.
- **2.17.0** : pages fixes. L'en-tête et les onglets ne bougent plus ; la page tient entre les deux et ne défile que si son contenu est long (sourates, listes, lectures). Les pages principales se divisent en sous-onglets (Quotidien : Aujourd'hui, Objectifs, Progression ; Prière : Horaires, Comprendre, 30 jours ; Apprendre : Mon parcours, Bibliothèque ; Plus : Pratique, Famille ; Profil : Profil, Paramètres, À propos) à la place des écrans empilés de la 2.1.0. Une seule échelle de texte pour toute l'application (12, 14, 16, 18, 22, 28 et 40 px, variables `--t-*` de styles.css), rien sous 12 px ; sur un petit écran, les espacements se resserrent et le texte garde sa taille (`fitPage()` dans app.js). Le réglage « Taille de la police » agit sur toute l'interface, et la taille de texte du téléphone est suivie sur les navigateurs qui le permettent (balise `text-scale`). Seule la zone `#main` défile : `overscroll-behavior` ne se pose que là.
- **2.18.0** : lecture au niveau d'une application native. Une longue sourate s'ouvre aussitôt (versets construits par lots de dix, `LOT` dans app.js) ; marquer un verset lu, mémorisé ou en signet ne reconstruit plus la page et ne la fige plus ; passer de la liste à la page arabe, ou changer la phonétique et la traduction, garde le verset sous les yeux ; un verset ouvert par un lien n'est plus rappelé à chaque toucher ; sur les pages longues, le décor animé se pose (il redessinait l'écran en continu) et le repère de défilement du téléphone paraît. Le remplissage s'interrompt dès que le doigt touche l'écran, sans quoi l'élan raccourcit ; `content-visibility` a le même défaut à l'essai.
- **2.19.0** : tafsir au quotidien. Dans Quotidien, un seul bloc réunit le sujet du jour et la date du calendrier musulman ; la page du sujet donne le verset, l'essentiel, un geste, puis « Approfondir » (replié) avec les extraits arabes. 366 sujets civils et 40 sujets liés au calendrier musulman, prioritaires à leur date (`tafsir/`). Date hégirienne : une seule source pour toute l'application, `hegire.js` (calendrier Umm al-Qourâ, années 1400 à 1500 H), à la place du calcul du navigateur, faux d'un jour certains mois à partir d'août 2029. Le réglage « Ajustement de la date hégirienne » reste appliqué partout.
- **2.19.1** : corrections de la double vérification avant lancement. Audio d'Abdul Basit aligné sur le verset affiché (ses fichiers suivent la numérotation de Warsh, `audMap` dans app.js) ; Âyat al-Koursî ouvre le bon verset (253) ; constellation protégée des étoiles de l'espace enfant et réparée ; ʿIshâʾ après minuit reste la prochaine prière ; cloches allumées seulement si le téléphone peut prévenir ; deux fenêtres ouvertes ne s'écrasent plus ; montants de la zakât lus avec tous les séparateurs et les chiffres arabes ; l'importation demande confirmation et filtre le fichier ; boutons sous les versets toujours visibles sur petit écran ; textes corrigés dans les quatre langues.
- **2.19.2** : contrôle de sécurité. Un lien de transfert reçu ne peut plus imposer son code parental à un appareil déjà utilisé, ni remplacer la page de la mosquée par une adresse étrangère à mawaqit.net ; une ville au fuseau inconnu d'un téléphone ancien ne bloque plus les horaires ; horaires du Maroc justes (GMT toute l'année depuis septembre 2026) même sur un téléphone dont les fuseaux ne sont pas à jour ; position arrondie à environ un kilomètre avant l'envoi à OpenStreetMap ; mention des sources de noms de lieux et de l'hébergement ; cache limité aux fichiers de NÛR et vérifié par empreinte (`SUMS` dans sw.js, à recalculer si le texte du Coran, la police ou une icône change) ; politique de sécurité resserrée (Supabase retiré tant que le compteur de présence est éteint, voir presence.js).
- **2.20.0** : nouvelle identité « Astrolabe ». Cinq couleurs en aplats, chacune avec un rôle (nuit, papier, lapis, brume, or), écrites une seule fois en tête de styles.css et déclinées en thèmes sombre, clair et contraste ; plus de dégradé, de flou ni d'animation sans fin. Navigation en quatre actes (Apprendre, Réciter, Méditer, Aimer) sur un arc gradué, l'étoile du centre ramenant à l'accueil ; l'accueil est un cadran de 24 heures, tracé par `cadranHTML` dans app.js, où chaque prière se coche d'un toucher. L'ancien onglet « Plus » devient « Tout NÛR » ; toutes les anciennes adresses (`#/priere`, `#/plus`…) restent valables et les données ne changent pas. Le thème sombre devient celui d'ouverture : les profils restés sur « Clair », valeur d'origine, y passent une fois (`settings.look`), avec un bouton de retour ; « Automatique » suit enfin le réglage du téléphone. Titres en Kufam (licence OFL, `fonts/LICENCE-Kufam.txt`). Icônes redessinées aux mêmes formes : empreintes `SUMS` recalculées.
- **2.20.1** : jours de jeûne. Aucun jeûne recommandé n'est plus proposé pendant le Ramaḍân, les deux Aïds, le 2 chawwâl les 11, 12 et 13 dhoû l-ḥidjdja et dès le 28 chaʿbân (`jeuneLibre` dans app.js, par où passe toute proposition de jeûne) ; l'accueil annonce ʿArafa, Tâsoûʿâʾ, ʿÂchoûrâʾ, les six jours de chawwâl et les jours de Tachrîq ; jours blancs et six jours de chawwâl recommandés selon les hadiths, avec la réserve de l'école malikite (avis de l'imam garant attendu) ; une règle « Les jours sans jeûne » dans la page Jeûne ; quatre langues.
- **2.20.2** : vie privée sur un téléphone partagé. Le micro se coupe dès que la fenêtre d'enregistrement se ferme (`recOff`) ; changer de profil ne laisse plus voir, en glissant entre les onglets, une page du profil précédent ; « Tout effacer » supprime aussi les récitations téléchargées et la mémoire de navigation (`wipeAll`) ; l'espace enfant ouvert depuis un profil adulte se quitte avec le code, quel que soit le chemin ; après cinq codes faux, attente de 1 à 15 minutes ; les pages de l'adulte se referment dès qu'on les quitte ; temps d'écran compté toutes les dix secondes ; une carte reçue indique que son message ne vient pas de NÛR ; l'export prévient que le fichier se lit sans mot de passe.
- **2.20.3** : cinq mentions remises au vrai. Sans lieu choisi, l'accueil et l'écran d'ouverture disent que les heures sont celles de Paris ; le premier écran est entièrement traduit dès l'ouverture ; une alerte de prière allumée rappelle qu'elle ne sonne qu'application ouverte ; la page À propos ne présente plus la traduction et les récitations comme absentes et renvoie à la politique de confidentialité ; un message du lecteur est traduit.
- **2.20.4** : avant le lancement. Sur iPhone et iPad, dans Safari, NÛR invite à l'installer sur l'écran d'accueil dès le premier écran, puis sur l'accueil, car Safari peut effacer la progression après 7 jours sans visite (webkit.org/tracking-prevention) ; la page Transfert explique comment tout garder. Les pages À propos et Conditions d'utilisation distinguent le palier Étincelle, validé par l'imam garant, des paliers Flamme et Lanterne, en cours de validation. Contrôle automatique avant chaque mise en ligne (`outils/controle.js`).
- **2.20.5** : bandeau « Nouvelle version de NÛR prête » fiable. Il ne se fie plus aux étiquettes du serveur (ETag), qui changent à chaque dépôt même sans nouveauté : il n'apparaît que si le service worker prêt porte un autre numéro de version que la page ouverte. Le bouton « Ouvrir » n'est donc proposé qu'une fois la version entièrement téléchargée, et le bandeau ne revient plus après la mise à jour. Une modification publiée sans nouveau numéro de version n'affiche aucun bandeau.
- **2.20.6** : les leçons et les quiz des paliers Flamme et Lanterne sont validés par l'imam garant ; les mentions « en cours de validation » sont retirées. Le palier Étoile, encore vide, n'est pas présenté comme validé.
- **2.20.7** : dates jusqu'en 2100. La table du calendrier musulman va jusqu'à la fin de 2106 (elle s'arrêtait en novembre 2077, fin de la table officielle Umm al-Qourâ) ; au-delà de 2077, c'est une prévision astronomique, que l'observation de la lune ou un changement de règle peut déplacer d'un jour. Le téléphone aux fuseaux horaires en retard pour le Maroc est reconnu à une date passée, et non future. Heures de prière contrôlées jusqu'en 2100 : à la minute près, face à un second calcul indépendant. Chaque gratitude garde désormais son jour (`addGrat`), pour pouvoir être relue des années plus tard ; les anciennes restent sans date.
- **2.21.0** : un seul chemin pour les cinq onglets. Chaque étape réunit leçons, acte essentiel et quiz, et allume une étoile ; un quiz de passage ouvre le palier suivant et donne un badge, sans seuil de points ni déclaration orale obligatoire ; « Mon ciel » remplace « Ma constellation » ; une rencontre courte suit chaque prière ; le palier Étoile (huit stations, perpétuel) est ouvert après la Lanterne. Les étapes déjà terminées restent allumées (`S.chemin`, repris une fois par profil). Les actes associés aux étapes, les rencontres et l'Étoile sont sourcés mais pas encore relus par l'imam garant, ce que l'application indique.
- **2.22.0** : ce qui doit durer. *Le merci qui revient* : une gratitude datée est rappelée sur l'accueil et dans Aimer, le même jour du calendrier musulman, chaque année. *Carnet de transmission* (adultes) : un verset, une invocation et des mots pour un proche, à imprimer ou à garder dans un fichier qui s'ouvre sans NÛR ; il reste sur l'appareil et suit l'export et le transfert (`S.carnet`). *NÛR sur papier* : heures de prière d'un mois, Al-Fâtiḥa et six sourates courtes. *La copie qui dure* : toute l'application dans un seul fichier HTML, sans internet ni serveur. Aucun texte religieux n'est ajouté. *Textes agrandis* (réglage de NÛR, du téléphone ou du navigateur) : les tuiles de « Ma routine du jour » ne dépassent plus du bord et passent sur une colonne quand il le faut, les versets et le dhikr sont centrés ; les onglets, la semaine et la carte de la prochaine prière tiennent dans l'écran. Les grilles s'écrivent `minmax(0, 1fr)`, jamais `1fr` seul.

Contrôle avant mise en ligne : `node outils/controle.js [dossier du site]` signale un fichier manquant, une empreinte ou un numéro de version oubliés. GitHub le lance à chaque proposition de changement et à chaque publication (`.github/workflows/controle.yml`). Il peut aussi vérifier la copie déposée sur un autre serveur : il suffit d'indiquer son dossier.

Tests automatiques : `/home/claude/work/scripts` (test_v13 à test_v17, test_offline16, test_pc2, test_palier, diag.py, domcheck.py).
