// Curated data lists. Kept as space-separated strings: smaller than array literals.

/**
 * Well-known throwaway inbox providers (subdomains match too). Every entry appears in both
 * github.com/disposable-email-domains/disposable-email-domains and the disposable-email-domains npm
 * package, except a few well-known services listed by only one of them. Privacy relays and alias
 * services that forward to a real inbox (duck.com, Apple Hide My Email, SimpleLogin, 33mail...) are
 * deliberately not included.
 */
export const DISPOSABLE =
  "0-mail.com 0815.ru 0815.su 0clickemail.com 0wnd.net 0wnd.org 10mail.org 10minemail.com" +
  " 10minutemail.be 10minutemail.cf 10minutemail.co.uk 10minutemail.com 10minutemail.de 10minutemail.net" +
  " 10minutesmail.com 1pad.de 1secmail.com 1secmail.net 1secmail.org 20email.eu 20minutemail.com" +
  " 20minutemail.it 30minutemail.com 4warding.com 4warding.net 4warding.org 60minutemail.com" +
  " amilegit.com anonbox.net anonymbox.com antispam.de armyspy.com bccto.me binkmail.com bobmail.info" +
  " brefmail.com bumpymail.com byom.de chacuo.net chammy.info cheatmail.de courriel.fr.nf" +
  " courrieltemporaire.com crazymailing.com cuvox.de dayrep.com deadaddress.com deadspam.com despam.it" +
  " despammed.com devnullmail.com discard.email discardmail.com discardmail.de dispomail.eu" +
  " disposableaddress.com disposableemailaddresses.com disposableinbox.com disposeamail.com" +
  " disposemail.com dispostable.com dodgeit.com dodgit.com dontreg.com dontsendmespam.de drdrb.net" +
  " dropmail.me dump-email.info dumpandjunk.com dumpmail.de dumpyemail.com easytrashmail.com einrot.com" +
  " einrot.de emailfake.com emailgenerator.de emailinfive.com emailmiser.com emailnax.com" +
  " emailondeck.com emailsensei.com emailtemporanea.com emailtemporanea.net emailtemporar.ro" +
  " emailtemporario.com.br emailtmp.com emailwarden.com emailxfer.com emlhub.com emlpro.com emltmp.com" +
  " ephemail.net esiix.com etranquil.com etranquil.net etranquil.org explodemail.com fakeinbox.com" +
  " fakeinformation.com fakemail.fr fakemail.net fakemailgenerator.com fexbox.org fexpost.com" +
  " fextemp.com filzmail.com fizmail.com fleckens.hu fr33mail.info frapmail.com friendlymail.co.uk" +
  " get1mail.com get2mail.fr getairmail.com getnada.cc getnada.com getonemail.com getonemail.net grr.la" +
  " gsrv.co.uk guerillamail.biz guerillamail.com guerillamail.de guerillamail.info guerillamail.net" +
  " guerillamail.org guerrillamail.biz guerrillamail.com guerrillamail.de guerrillamail.info" +
  " guerrillamail.net guerrillamail.org guerrillamailblock.com gustr.com haltospam.com harakirimail.com" +
  " hatespam.org hidemail.de hmamail.com hulapla.de ieatspam.eu ieatspam.info imails.info inboxalias.com" +
  " inboxbear.com inboxclean.com inboxclean.org inboxkitten.com incognitomail.com incognitomail.net" +
  " incognitomail.org instant-mail.de jetable.com jetable.fr.nf jetable.net jetable.org jourrapide.com" +
  " kasmail.com killmail.com killmail.net koszmail.pl kurzepost.de letthemeatspam.com linshiyouxiang.net" +
  " litedrop.com lookugly.com lortemail.dk m4ilweb.info mail-temp.com mail-temporaire.fr mail4trash.com" +
  " mail7.io mailbidon.com mailbox.in.ua mailcatch.com maildrop.cc maileater.com mailexpire.com" +
  " mailfa.tk mailforspam.com mailfreeonline.com mailguard.me mailhazard.com mailhazard.us mailhz.me" +
  " mailimate.com mailin8r.com mailinater.com mailinator.com mailinator.net mailinator.org mailinator.us" +
  " mailinator2.com mailincubator.com mailismagic.com mailme24.com mailmetrash.com mailnator.com" +
  " mailnesia.com mailnull.com mailpoof.com mailquack.com mailrock.biz mailsac.com mailscrap.com" +
  " mailsiphon.com mailslapping.com mailslite.com mailtemp.info mailtothis.com mailzilla.com" +
  " mailzilla.org mega.zik.dj meltmail.com mintemail.com minuteinbox.com moakt.cc moakt.com moakt.ws" +
  " mohmal.com moncourrier.fr.nf monemail.fr.nf monmail.fr.nf monumentmail.com mt2015.com mvrht.com" +
  " mvrht.net mycleaninbox.net myphantomemail.com mytemp.email mytempemail.com mytempmail.com" +
  " mytrashmail.com nada.email no-spam.ws noclickemail.com nogmailspam.info nomail.xl.cx nomail2me.com" +
  " nomorespamemails.com nospam.ze.tc nospam4.us nospamfor.us nospamthanks.info notmailinator.com" +
  " nowmymail.com nurfuerspam.de objectmail.com oneoffemail.com onewaymail.com owlpic.com" +
  " pancakemail.com pokemail.net pookmail.com proxymail.eu putthisinyourspamdatabase.com quickinbox.com" +
  " rcpt.at reallymymail.com receiveee.com rejectmail.com rhyta.com rmqkr.net rppkn.com safetymail.info" +
  " selfdestructingmail.com sendspamhere.com sharklasers.com shitmail.me shortmail.net skeefmail.com" +
  " slaskpost.se slopsbox.com smailpro.com smashmail.de smellfear.com snakemail.com sofimail.com" +
  " sogetthis.com spam.la spam.su spam4.me spamavert.com spambob.com spambob.net spambob.org spambog.com" +
  " spambog.de spambog.ru spambox.info spambox.me spambox.us spamcero.com spamcorptastic.com" +
  " spamcowboy.com spamcowboy.net spamcowboy.org spamday.com spamdecoy.net spamfree.eu spamfree24.com" +
  " spamfree24.de spamfree24.eu spamfree24.info spamfree24.net spamfree24.org spamherelots.com" +
  " spamhereplease.com spamhole.com spamify.com spamkill.info spaml.com spaml.de spamobox.com" +
  " spamspot.com spamstack.net spamthis.co.uk spamthisplease.com spamtrail.com speed.1s.fr" +
  " streetwisemail.com supergreatmail.com supermailer.jp superrito.com suremail.info tagyourself.com" +
  " teleworm.com teleworm.us temp-mail.com temp-mail.de temp-mail.org temp-mail.ru temp-mails.com" +
  " tempail.com tempalias.com tempemail.biz tempemail.com tempemail.net tempinbox.co.uk tempinbox.com" +
  " tempm.com tempmail.de tempmail.dev tempmail.email tempmail.io tempmail.it tempmail.ninja" +
  " tempmail.plus tempmail.us tempmail2.com tempmailer.com tempmailer.de tempmailin.com tempmailo.com" +
  " tempmails.net tempomail.fr temporarily.de temporarioemail.com.br temporaryemail.net" +
  " temporaryemail.us temporaryforwarding.com temporaryinbox.com temporarymailaddress.com tempr.email" +
  " tempsky.com thanksnospam.info thankyou2010.com thisisnotmyrealemail.com throwam.com" +
  " throwawayemailaddress.com throwawaymail.com tmail.ws tmailinator.com tmails.net tmpeml.com" +
  " tmpmail.net tmpmail.org tradermail.info trash-amil.com trash-mail.at trash-mail.com trash-mail.de" +
  " trash-me.com trash2009.com trashdevil.com trashdevil.de trashemail.de trashinbox.com trashmail.at" +
  " trashmail.com trashmail.de trashmail.io trashmail.me trashmail.net trashmail.org trashmail.ws" +
  " trashmailer.com trashymail.com trashymail.net twinmail.de venompen.com veryrealemail.com viditag.com" +
  " webm4il.info wegwerfadresse.de wegwerfemail.de wegwerfmail.de wegwerfmail.net wegwerfmail.org" +
  " whyspam.me wilemail.com willselfdestruct.com wuzup.net wuzupmail.net wwjmp.com wwwnew.eu xmaily.com" +
  " xojxe.com yoggm.com yopmail.com yopmail.fr yopmail.gq yopmail.net zehnminuten.de zehnminutenmail.de" +
  " zetmail.com zippymail.info";

/** Free consumer mailbox providers and ISPs (exact domain match). */
export const FREE =
  "126.com 139.com 163.com 189.cn abv.bg aim.com aliceadsl.fr alice.it aliyun.com aol.com aol.co.uk" +
  " aol.de aol.fr aol.it arcor.de atlas.cz att.net azet.sk bbox.fr bellsouth.net bigmir.net bigpond.com" +
  " bigpond.net.au bk.ru bluewin.ch blueyonder.co.uk bol.com.br btinternet.com centrum.cz" +
  " centurylink.net charter.net citromail.hu club-internet.fr comcast.net consultant.com cox.net" +
  " daum.net dir.bg disroot.org dr.com earthlink.net email.com email.cz email.it engineer.com" +
  " fastmail.com fastmail.fm foxmail.com free.fr freemail.hu freenet.de frontier.com games.com gazeta.pl" +
  " globo.com globomail.com gmail.com gmx.at gmx.ch gmx.com gmx.co.uk gmx.de gmx.es gmx.fr gmx.it" +
  " gmx.net gmx.us googlemail.com hanmail.net hetnet.nl hey.com hispeed.ch home.nl hotmail.at hotmail.be" +
  " hotmail.ca hotmail.ch hotmail.co.in hotmail.co.jp hotmail.com hotmail.com.ar hotmail.com.au" +
  " hotmail.com.br hotmail.com.mx hotmail.co.uk hotmail.de hotmail.dk hotmail.es hotmail.fi hotmail.fr" +
  " hotmail.gr hotmail.it hotmail.nl hotmail.no hotmail.se hushmail.com icloud.com ig.com.br inbox.com" +
  " inbox.lv inbox.ru interia.pl internet.ru i.ua juno.com kakao.com kpnmail.nl laposte.net libero.it" +
  " list.ru live.at live.be live.ca live.cl live.cn live.com live.com.ar live.com.au live.com.mx" +
  " live.co.uk live.co.za live.de live.dk live.fr live.ie live.in live.it live.jp live.nl live.no" +
  " live.se love.com mac.com mail.bg mailbox.org mail.com mailfence.com mail.ru me.com meta.ua msn.com" +
  " myself.com nate.com naver.com netzero.net neuf.fr ntlworld.com o2.pl onet.pl op.pl optonline.net" +
  " optusnet.com.au orange.fr outlook.at outlook.be outlook.cl outlook.co.id outlook.com outlook.com.ar" +
  " outlook.com.au outlook.com.br outlook.com.mx outlook.co.nz outlook.co.th outlook.co.uk outlook.de" +
  " outlook.dk outlook.es outlook.fr outlook.ie outlook.in outlook.it outlook.jp outlook.sa passport.com" +
  " planet.nl pm.me post.com post.cz posteo.de posteo.net protonmail.ch protonmail.com proton.me qq.com" +
  " rambler.ru rediffmail.com riseup.net roadrunner.com rocketmail.com rogers.com runbox.com sapo.pt" +
  " sbcglobal.net seznam.cz sfr.fr shaw.ca sina.cn sina.com sky.com skynet.be sohu.com startmail.com" +
  " sympatico.ca talktalk.net techie.com telenet.be telus.net terra.com.br tin.it tiscali.co.uk" +
  " tiscali.it tlen.pl t-online.de tuta.com tuta.io tutamail.com tutanota.com tutanota.de twc.com" +
  " ukr.net uol.com.br usa.com verizon.net videotron.ca vip.163.com vip.qq.com virgilio.it" +
  " virginmedia.com walla.co.il walla.com wanadoo.fr web.de windowslive.com windstream.net wow.com wp.pl" +
  " writeme.com xtra.co.nz yahoo.at yahoo.be yahoo.ca yahoo.co.id yahoo.co.in yahoo.co.jp yahoo.com" +
  " yahoo.com.ar yahoo.com.au yahoo.com.br yahoo.com.hk yahoo.com.mx yahoo.com.ph yahoo.com.sg" +
  " yahoo.com.tw yahoo.com.vn yahoo.co.nz yahoo.co.th yahoo.co.uk yahoo.co.za yahoo.de yahoo.dk yahoo.es" +
  " yahoo.fr yahoo.gr yahoo.ie yahoo.in yahoo.it yahoo.nl yahoo.no yahoo.pl yahoo.se yandex.by" +
  " yandex.com yandex.com.tr yandex.kz yandex.ru yandex.ua ya.ru yeah.net ygm.com ymail.com ziggo.nl" +
  " zoho.com zohomail.com zohomail.eu";

/** Domains used for typo suggestions, most popular first (ties go to the earlier entry). */
export const POPULAR =
  "gmail.com yahoo.com hotmail.com outlook.com icloud.com aol.com live.com msn.com me.com mac.com" +
  " googlemail.com ymail.com rocketmail.com protonmail.com proton.me comcast.net verizon.net att.net" +
  " sbcglobal.net bellsouth.net charter.net earthlink.net optonline.net cox.net yahoo.co.uk" +
  " hotmail.co.uk outlook.co.uk live.co.uk btinternet.com yahoo.co.in rediffmail.com yahoo.ca hotmail.ca" +
  " yahoo.fr hotmail.fr outlook.fr live.fr orange.fr wanadoo.fr laposte.net yahoo.de hotmail.de" +
  " outlook.de gmx.de gmx.net web.de t-online.de yahoo.es hotmail.es outlook.es yahoo.it hotmail.it" +
  " libero.it yahoo.com.br hotmail.com.br uol.com.br bol.com.br yahoo.com.au bigpond.com yahoo.co.jp" +
  " mail.ru yandex.ru qq.com 163.com fastmail.com tutanota.com zoho.com mail.com gmx.com";

/** Role (shared) mailbox names, compared with `.`, `-` and `_` removed and any `+tag` stripped. */
export const ROLE =
  "abuse admin administrator hostmaster postmaster webmaster webadmin root sysadmin noreply donotreply" +
  " nobody mailerdaemon bounce bounces support help helpdesk techsupport info information contact" +
  " contactus hello sales marketing billing accounts accounting finance invoices payments office team" +
  " staff all everyone hr jobs careers recruiting recruitment security privacy legal compliance press" +
  " media pr news newsletter notifications alerts feedback enquiries enquiry inquiries inquiry service" +
  " services customerservice customercare customersupport care orders shop store booking bookings" +
  " reservations admissions it tech dev devops ops operations mail email www ftp list listserv majordomo" +
  " subscribe unsubscribe investors ir partners partnerships affiliates social community events" +
  " membership members";

/** Misspelled top-level domains that are not real TLDs, mapped to the intended one. */
export const TLD_TYPOS: Readonly<Record<string, string>> = {
  con: "com", cpm: "com", cmo: "com", ocm: "com", vom: "com", xom: "com", comm: "com", coom: "com",
  cim: "com", c0m: "com", conm: "com", comn: "com", clm: "com", cok: "com", cpom: "com", comj: "com",
  ckm: "com", coim: "com",
  nte: "net", ner: "net", nett: "net", nwt: "net", ney: "net", nrt: "net",
  ogr: "org", rog: "org", orgg: "org", prg: "org",
};
