// The Impressum (Austrian law: § 5 ECG, § 25 Mediengesetz). German is the legal
// original, the others translate it. The street address is written only here and
// in the privacy notice's controller block (lib/legal-pages.test.js checks); the
// terms page shows it too, taken from OPERATOR below (owner, 2026-12-12).
//
// Once the business is registered, add this as a further section in every
// language (no EU ODR link):
//   Aufsichtsbehörde: Bezirkshauptmannschaft Lienz · Mitglied der Wirtschaftskammer Tirol ·
//   Anwendbare Rechtsvorschriften: Gewerbeordnung (www.ris.bka.gv.at) · UID: [later]
export const OPERATOR = ['Rene Kostmann', 'Siedlerstraße 19', '9900 Lienz']
export const EMAIL = 'info@metablend.app'

export const IMPRESSUM = {
  de: {
    title: 'Impressum', basis: 'Informationen gemäß § 5 ECG und Offenlegung gemäß § 25 Mediengesetz',
    operator: 'Medieninhaber und Betreiber', country: 'Österreich', contact: 'Kontakt', email: 'E-Mail',
    // § 25 Abs. 2 Mediengesetz: the ownership behind the media owner (owner, 2026-12-10), in every language
    ownership: 'Medieninhaber: Rene Kostmann, Alleininhaber',
    business: 'Unternehmensgegenstand', businessText: 'Entwicklung und Bereitstellung von Software und Wetterprognosediensten.',
    line: 'Grundlegende Richtung (Blattlinie)', lineText: 'Bereitstellung von Wetterinformationen und aggregierten Prognosedaten.',
  },
  en: {
    title: 'Legal notice (Impressum)', basis: 'Information pursuant to § 5 ECG and disclosure pursuant to § 25 Mediengesetz',
    operator: 'Media owner and operator', country: 'Austria', contact: 'Contact', email: 'Email',
    ownership: 'Media owner: Rene Kostmann, sole owner',
    business: 'Object of the business', businessText: 'Development and provision of software and weather forecast services.',
    line: 'Basic direction (editorial line)', lineText: 'Provision of weather information and aggregated forecast data.',
  },
  fr: {
    title: 'Mentions légales (Impressum)', basis: 'Informations conformément au § 5 ECG et publication conformément au § 25 Mediengesetz',
    operator: 'Propriétaire du média et exploitant', country: 'Autriche', contact: 'Contact', email: 'E-mail',
    ownership: 'Propriétaire du média : Rene Kostmann, propriétaire unique',
    business: 'Objet de l’entreprise', businessText: 'Développement et mise à disposition de logiciels et de services de prévisions météorologiques.',
    line: 'Orientation fondamentale (ligne éditoriale)', lineText: 'Mise à disposition d’informations météorologiques et de données de prévision agrégées.',
  },
  es: {
    title: 'Aviso legal (Impressum)', basis: 'Información conforme al § 5 ECG y divulgación conforme al § 25 Mediengesetz',
    operator: 'Titular del medio y operador', country: 'Austria', contact: 'Contacto', email: 'Correo electrónico',
    ownership: 'Titular del medio: Rene Kostmann, propietario único',
    business: 'Objeto de la empresa', businessText: 'Desarrollo y puesta a disposición de software y servicios de previsión meteorológica.',
    line: 'Orientación fundamental (línea editorial)', lineText: 'Puesta a disposición de información meteorológica y datos de previsión agregados.',
  },
  it: {
    title: 'Note legali (Impressum)', basis: 'Informazioni ai sensi del § 5 ECG e dichiarazione ai sensi del § 25 Mediengesetz',
    operator: 'Titolare del mezzo di comunicazione e gestore', country: 'Austria', contact: 'Contatto', email: 'E-mail',
    ownership: 'Titolare del mezzo di comunicazione: Rene Kostmann, titolare unico',
    business: 'Oggetto dell’attività', businessText: 'Sviluppo e fornitura di software e servizi di previsioni meteorologiche.',
    line: 'Orientamento fondamentale (linea editoriale)', lineText: 'Fornitura di informazioni meteorologiche e dati di previsione aggregati.',
  },
  nl: {
    title: 'Colofon (Impressum)', basis: 'Informatie volgens § 5 ECG en openbaarmaking volgens § 25 Mediengesetz',
    operator: 'Media-eigenaar en exploitant', country: 'Oostenrijk', contact: 'Contact', email: 'E-mail',
    ownership: 'Media-eigenaar: Rene Kostmann, enige eigenaar',
    business: 'Bedrijfsdoel', businessText: 'Ontwikkeling en aanbieding van software en weersverwachtingsdiensten.',
    line: 'Basisrichting (redactionele lijn)', lineText: 'Aanbieding van weersinformatie en samengevoegde verwachtingsgegevens.',
  },
  pl: {
    title: 'Nota prawna (Impressum)', basis: 'Informacje zgodnie z § 5 ECG i ujawnienie zgodnie z § 25 Mediengesetz',
    operator: 'Właściciel medium i operator', country: 'Austria', contact: 'Kontakt', email: 'E-mail',
    ownership: 'Właściciel medium: Rene Kostmann, jedyny właściciel',
    business: 'Przedmiot działalności', businessText: 'Tworzenie i udostępnianie oprogramowania oraz usług prognozowania pogody.',
    line: 'Podstawowy kierunek (linia redakcyjna)', lineText: 'Udostępnianie informacji pogodowych i zbiorczych danych prognostycznych.',
  },
  cs: {
    title: 'Právní informace (Impressum)', basis: 'Informace podle § 5 ECG a zveřejnění podle § 25 Mediengesetz',
    operator: 'Vlastník média a provozovatel', country: 'Rakousko', contact: 'Kontakt', email: 'E-mail',
    ownership: 'Vlastník média: Rene Kostmann, jediný vlastník',
    business: 'Předmět podnikání', businessText: 'Vývoj a poskytování softwaru a služeb předpovědi počasí.',
    line: 'Základní zaměření (redakční linie)', lineText: 'Poskytování informací o počasí a souhrnných předpovědních dat.',
  },
  sl: {
    title: 'Pravno obvestilo (Impressum)', basis: 'Informacije v skladu s § 5 ECG in razkritje v skladu s § 25 Mediengesetz',
    operator: 'Lastnik medija in upravljavec', country: 'Avstrija', contact: 'Stik', email: 'E-pošta',
    ownership: 'Lastnik medija: Rene Kostmann, edini lastnik',
    business: 'Predmet poslovanja', businessText: 'Razvoj in zagotavljanje programske opreme ter storitev vremenskih napovedi.',
    line: 'Temeljna usmeritev (uredniška linija)', lineText: 'Zagotavljanje vremenskih informacij in združenih napovednih podatkov.',
  },
  pt: {
    title: 'Aviso legal (Impressum)', basis: 'Informações nos termos do § 5 ECG e divulgação nos termos do § 25 Mediengesetz',
    operator: 'Proprietário da mídia e operador', country: 'Áustria', contact: 'Contato', email: 'E-mail',
    ownership: 'Titular do meio de comunicação: Rene Kostmann, proprietário único',
    business: 'Objeto da empresa', businessText: 'Desenvolvimento e disponibilização de software e serviços de previsão do tempo.',
    line: 'Orientação fundamental (linha editorial)', lineText: 'Disponibilização de informações meteorológicas e dados de previsão agregados.',
  },
  ja: {
    title: '法的表示（Impressum）', basis: 'ECG第5条に基づく情報およびMediengesetz第25条に基づく開示',
    operator: 'メディア所有者および運営者', country: 'オーストリア', contact: '連絡先', email: 'メール',
    ownership: 'メディア所有者：Rene Kostmann（単独所有者）',
    business: '事業目的', businessText: 'ソフトウェアおよび天気予報サービスの開発と提供。',
    line: '基本方針（編集方針）', lineText: '気象情報および集約された予報データの提供。',
  },
  zh: {
    title: '法律声明（Impressum）', basis: '依据 ECG 第 5 条提供的信息及依据 Mediengesetz 第 25 条的披露',
    operator: '媒体所有人及运营者', country: '奥地利', contact: '联系方式', email: '电子邮件',
    ownership: '媒体所有人：Rene Kostmann（唯一所有人）',
    business: '经营范围', businessText: '开发和提供软件及天气预报服务。',
    line: '基本方向（编辑方针）', lineText: '提供天气信息和汇总的预报数据。',
  },
  ko: {
    title: '법적 고지(Impressum)', basis: 'ECG 제5조에 따른 정보 및 Mediengesetz 제25조에 따른 공개',
    operator: '미디어 소유자 및 운영자', country: '오스트리아', contact: '연락처', email: '이메일',
    ownership: '매체 소유자: Rene Kostmann(단독 소유자)',
    business: '사업 목적', businessText: '소프트웨어 및 일기예보 서비스의 개발과 제공.',
    line: '기본 방향(편집 방침)', lineText: '기상 정보 및 종합 예보 데이터의 제공.',
  },
}
