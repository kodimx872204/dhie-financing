/* English / French strings and number formats for the public site.
 * Static text: elements with data-i18n="key". Sentences with live values: I18N.tpl(el, key, vars),
 * where a var given as {b: text} is shown in bold. Add a key to both languages. */
(function () {
  'use strict';
  const D = { en: {}, fr: {} };
  const add = (key, en, fr) => { D.en[key] = en; D.fr[key] = fr; };

  // ---------- Chrome ----------
  add('skip', 'Skip to content', 'Aller au contenu');
  add('brand', 'DRC Health Intelligence Engine', 'DRC Health Intelligence Engine');
  add('brand.tag', 'Evidence for health financing decisions', 'Des données pour décider du financement de la santé');
  add('nav.findings', 'Questions', 'Questions'); add('nav.targets', 'Targets', 'Cibles'); add('nav.sim', 'Simulator', 'Simulateur');
  add('nav.outcomes', 'Outcomes', 'Résultats'); add('nav.trend', 'Trends', 'Tendances'); add('nav.compare', 'Comparisons', 'Comparaisons');
  add('nav.data', 'Data', 'Données'); add('nav.about', 'About', 'À propos');
  add('lang.label', 'Language', 'Langue');
  add('hero.kicker', 'Data focus · Health financing', 'Données · Financement de la santé');
  add('hero.title', 'How the DRC pays for health, and how it compares', 'Comment la RDC finance la santé, et comment elle se compare');
  add('hero.lede', 'Over {win}, the DRC government spent {drc} per person on health (constant {y} US$), {pct} of the {grp} median of {med}. It ranks {rank} of {of}, where 1 is the highest.',
    'Sur la période {win}, l’État congolais a dépensé {drc} par habitant pour la santé (dollars constants de {y}), soit {pct} de la médiane des pays {grp} ({med}). La RDC se classe {rank}e sur {of}, 1 étant le niveau le plus élevé.');
  add('hero.byline', 'Data: {release} · {source}', 'Données : {release} · {source}');
  add('focus.title', 'Data in focus', 'Les chiffres clés');
  add('focus.gghed', 'government health spending per person in {year}, in constant {y} US$', 'de dépenses publiques de santé par habitant en {year}, en dollars constants de {y}');
  add('focus.share', 'of the government budget went to health in {year}. The Abuja target is 15%.', 'du budget de l’État consacré à la santé en {year}. La cible d’Abuja est de 15 %.');
  add('focus.u5mr', 'children per 1,000 live births die before age five ({year}). The SDG target is 25.', 'enfants sur 1 000 naissances vivantes meurent avant cinq ans ({year}). La cible des ODD est de 25.');
  add('focus.oop', 'of health spending is paid out of pocket by households ({year}).', 'des dépenses de santé sont payées directement par les ménages ({year}).');

  // ---------- Filters ----------
  add('f.group', 'Peer group', 'Groupe de comparaison'); add('f.country', 'Compare with a country', 'Comparer avec un pays');
  add('f.ind', 'Indicator for the charts', 'Indicateur des graphiques'); add('f.win', 'Comparison window', 'Période de comparaison');
  add('f.years', 'Years', 'Années'); add('f.allyears', 'All years', 'Toutes les années'); add('f.docyears', 'Documented years only', 'Années documentées seulement');
  add('f.reset', 'Reset', 'Réinitialiser'); add('f.share', 'Copy link', 'Copier le lien'); add('f.none', 'None', 'Aucun');
  add('f.copied', 'Link to this view copied.', 'Lien vers cette vue copié.'); add('f.copyfail', 'Copy this address to share the view: {url}', 'Copiez cette adresse pour partager la vue : {url}');
  add('grpopt.lic', 'Low-income Africa', 'Afrique à faible revenu'); add('grpopt.eac', 'EAC', 'EAC'); add('grpopt.sadc', 'SADC', 'SADC');
  add('grpopt.eccas', 'ECCAS', 'CEEAC'); add('grpopt.fcs', 'Fragile & conflict-affected (selected)', 'États fragiles et touchés par un conflit (sélection)');
  add('grp.lic', 'low-income Africa', 'd’Afrique à faible revenu'); add('grp.eac', 'EAC', 'de l’EAC'); add('grp.sadc', 'SADC', 'de la SADC');
  add('grp.eccas', 'ECCAS', 'de la CEEAC'); add('grp.fcs', 'fragile and conflict-affected', 'fragiles et touchés par un conflit');
  add('loading', 'Loading data…', 'Chargement des données…');
  add('loaderr', 'The data could not be loaded. Check that data/drc_peers_panel.csv is deployed next to this page, then reload.', 'Les données n’ont pas pu être chargées. Vérifiez que data/drc_peers_panel.csv est déployé à côté de cette page, puis rechargez.');

  // ---------- Indicators ----------
  add('ind.gghed_pc_const', 'Government health spending per person ({y} US$)', 'Dépenses publiques de santé par habitant ($ US de {y})');
  add('ind.che_pc_const', 'Health spending per person ({y} US$)', 'Dépenses de santé par habitant ($ US de {y})');
  add('ind.che_gdp', 'Health spending, % of GDP', 'Dépenses de santé, % du PIB');
  add('ind.gghed_gdp', 'Government health spending, % of GDP', 'Dépenses publiques de santé, % du PIB');
  add('ind.gge_gdp', 'Government spending (all sectors), % of GDP', 'Dépenses publiques totales, % du PIB');
  add('ind.gghed_gge', 'Health share of government spending (%)', 'Part de la santé dans les dépenses publiques (%)');
  add('ind.gghed_che', 'Government share of health spending (%)', 'Part de l’État dans les dépenses de santé (%)');
  add('ind.oops_che', 'Out-of-pocket share of health spending (%)', 'Part des paiements directs dans les dépenses de santé (%)');
  add('ind.ext_che', 'External share of health spending (%)', 'Part des financements extérieurs dans les dépenses de santé (%)');
  add('ind.uhc_sci', 'UHC service coverage index (0–100)', 'Indice de couverture des services de la CSU (0–100)');
  add('ind.mmr', 'Maternal mortality (per 100,000 live births)', 'Mortalité maternelle (pour 100 000 naissances vivantes)');
  add('ind.u5mr', 'Under-5 mortality (per 1,000 live births)', 'Mortalité des moins de 5 ans (pour 1 000 naissances vivantes)');
  add('ind.mort5_14', 'Mortality aged 5–14 (per 1,000 children)', 'Mortalité des 5–14 ans (pour 1 000 enfants)');
  add('ind.adult_mort', 'Adult mortality, ages 15–60 (per 1,000)', 'Mortalité adulte, 15–60 ans (pour 1 000)');
  add('ind.cata10', 'Catastrophic health spending, >10% of household budget (% of population)', 'Dépenses de santé catastrophiques, >10 % du budget des ménages (% de la population)');
  add('ind.cata25', 'Catastrophic health spending, >25% of household budget (% of population)', 'Dépenses de santé catastrophiques, >25 % du budget des ménages (% de la population)');
  add('ind.cdr', 'Crude death rate (per 1,000 population)', 'Taux brut de mortalité (pour 1 000 habitants)');
  add('short.uhc_sci', 'UHC index', 'Indice CSU'); add('short.mmr', 'Maternal mortality', 'Mortalité maternelle'); add('short.u5mr', 'Under-5 mortality', 'Mortalité des moins de 5 ans');
  add('short.mort5_14', 'Mortality aged 5–14', 'Mortalité des 5–14 ans'); add('short.adult_mort', 'Adult mortality', 'Mortalité adulte');
  add('short.cata10', 'Catastrophic >10%', 'Catastrophiques >10 %'); add('short.cata25', 'Catastrophic >25%', 'Catastrophiques >25 %'); add('short.cdr', 'Crude death rate', 'Taux brut de mortalité');
  add('tgt.gghed_gge', 'Abuja 15%', 'Abuja 15 %'); add('tgt.gghed_gdp', '5% of GDP', '5 % du PIB'); add('tgt.oops_che', 'OOP ≤ 20%', 'Paiements directs ≤ 20 %');
  add('tgt.mmr', 'SDG 3.1 and PNDS 2030: < 70', 'ODD 3.1 et PNDS 2030 : < 70'); add('tgt.u5mr', 'SDG 3.2 and PNDS 2030: ≤ 25', 'ODD 3.2 et PNDS 2030 : ≤ 25');
  add('nat.csu_uhc', 'PSN-CSU: 60 by 2030', 'PSN-CSU : 60 d’ici 2030'); add('nat.csu_mmr', 'PSN-CSU: halve by 2030 (2019: {b})', 'PSN-CSU : diviser par deux d’ici 2030 (2019 : {b})');
  add('nat.csu_u5mr', 'PSN-CSU: halve by 2030 (2019: {b})', 'PSN-CSU : diviser par deux d’ici 2030 (2019 : {b})'); add('nat.csu_che', 'PSN-CSU: US$64 per person by 2030, all sources', 'PSN-CSU : 64 $ US par habitant d’ici 2030, toutes sources');
  add('nat.pnds_cdr', 'PNDS: 7 per 1,000 by 2033', 'PNDS : 7 pour 1 000 d’ici 2033');
  add('tgrp.national', 'National commitments (PSN-CSU 2021–2030, PNDS-PS 2024–2033)', 'Engagements nationaux (PSN-CSU 2021–2030, PNDS-PS 2024–2033)');
  add('tgrp.target', 'International benchmarks', 'Repères internationaux'); add('tgrp.peer', 'Peer median', 'Médiane des pairs');

  // ---------- Generic chart words ----------
  add('drc', 'DRC', 'RDC'); add('peerMedian', 'Peer median', 'Médiane des pairs'); add('middle50', 'Middle 50% of peers', '50 % centraux des pairs');
  add('middle50short', 'Middle 50%', '50 % centraux'); add('peersWithData', 'Peers with data', 'Pairs avec données');
  add('documented', 'documented', 'documenté'); add('estimate', 'WHO estimate', 'estimation OMS'); add('target', 'Target: {t}', 'Cible : {t}');
  add('nodata', 'No data for this selection.', 'Pas de données pour cette sélection.'); add('loadfail', 'This chart could not load.', 'Ce graphique n’a pas pu être chargé.');
  add('peerGroup', 'Peer group', 'Groupe de pairs'); add('otherCountries', 'Other countries', 'Autres pays'); add('trendLine', 'Trend across countries', 'Tendance entre pays');
  add('incomeTrend', 'Income trend', 'Tendance selon le revenu'); add('gdppc', 'GDP per person', 'PIB par habitant'); add('value', 'Value', 'Valeur');
  add('govHealthPc', 'Govt health spending', 'Dépenses publiques de santé'); add('perPerson', 'per person', 'par habitant');
  add('mix.gov', 'Government', 'État'); add('mix.oop', 'Out-of-pocket', 'Paiements directs'); add('mix.opv', 'Other private', 'Autres privés');
  add('mix.opvLong', 'Other private (insurance, NGOs, firms)', 'Autres privés (assurances, ONG, entreprises)'); add('mix.ext', 'External', 'Extérieur'); add('mix.extLong', 'External (donors)', 'Extérieur (bailleurs)');

  // ---------- Sections ----------
  add('sec.findings.k', 'Evidence and questions', 'Données et questions'); add('sec.findings.t', 'Questions for policy dialogue', 'Questions pour le dialogue sur les politiques');
  add('sec.findings.d', 'What the data show for the peer group selected above, and the questions they raise. Generated automatically from public data: they are a starting point for discussion with the national teams who know the context, not recommendations.', 'Ce que montrent les données pour le groupe de comparaison choisi, et les questions qu’elles soulèvent. Générées automatiquement à partir de données publiques, elles servent de point de départ à la discussion avec les équipes nationales qui connaissent le contexte ; ce ne sont pas des recommandations.');
  add('suggested', 'Options to discuss (team only): ', 'Options à discuter (équipe uniquement) : '); add('question', 'Question: ', 'Question : '); add('nofindings', 'No major gaps found for this peer group.', 'Aucun écart majeur pour ce groupe de comparaison.');
  add('role.short', 'Policy choices rest with the competent Congolese authorities. This site provides independent evidence to support their work.', 'Les choix de politique relèvent des autorités congolaises compétentes. Ce site apporte des données indépendantes en appui à leur travail.');
  add('role.more', 'Role and independence', 'Rôle et indépendance');
  add('role.text', 'Policy choices rest with the competent Congolese authorities. The DRC Health Intelligence Engine is an independent analytical resource: it compiles public data, compares them with peers and with the country’s own commitments, and raises questions for dialogue. It does not speak for any government body and does not make recommendations in public.', 'Les choix de politique relèvent des autorités congolaises compétentes. Le DRC Health Intelligence Engine est une ressource d’analyse indépendante : il rassemble des données publiques, les compare à celles de pays pairs et aux engagements du pays, et soulève des questions pour le dialogue. Il ne parle au nom d’aucune institution publique et ne formule pas de recommandations en public.');
  add('team.note', 'Team view: options to discuss are shown under each question. They are not visible to the public.', 'Vue équipe : les options à discuter figurent sous chaque question. Elles ne sont pas visibles du public.');
  add('team.brief', 'Download briefing note', 'Télécharger la note d’information');
  add('brief.title', 'DRC health financing: evidence and questions for policy dialogue', 'Financement de la santé en RDC : données et questions pour le dialogue sur les politiques');
  add('brief.restricted', 'For discussion with counterparts. Not for publication.', 'Pour discussion avec les homologues. Ne pas publier.');
  add('brief.meta', 'Prepared {d}. Peer group: {grp}. Period: {win}. Data: {release}, WHO Global Health Observatory, UN IGME.', 'Préparée le {d}. Groupe de comparaison : {grp}. Période : {win}. Données : {release}, Observatoire mondial de la santé (OMS), UN IGME.');
  add('brief.foot', 'Figures and definitions: {url}', 'Chiffres et définitions : {url}');
  add('about.k', 'About', 'À propos'); add('about.t', 'Role and independence', 'Rôle et indépendance');
  add('about.h1', 'What this site is', 'Ce qu’est ce site');
  add('about.p1', 'A public, bilingual benchmark of the Democratic Republic of the Congo’s health financing, service coverage and health outcomes, compared with African peers and measured against the targets the country has set itself in the PSN-CSU 2021–2030 and the PNDS-PS 2024–2033.', 'Un outil public et bilingue de comparaison du financement de la santé, de la couverture des services et des résultats de santé de la République démocratique du Congo avec ceux de pays africains, mesurés au regard des cibles que le pays s’est fixées dans le PSN-CSU 2021–2030 et le PNDS-PS 2024–2033.');
  add('about.h2', 'How it works with national teams', 'Comment il travaille avec les équipes nationales');
  add('about.p2', 'The public page shows evidence and questions only. Options for discussion are shared privately, on request, with the teams responsible for health financing and planning. Analyses can be adapted to a specific question, province or budget cycle.', 'La page publique présente uniquement des données et des questions. Les options de discussion sont partagées en privé, sur demande, avec les équipes chargées du financement de la santé et de la planification. Les analyses peuvent être adaptées à une question, une province ou un cycle budgétaire précis.');
  add('about.h3', 'Sources and corrections', 'Sources et corrections');
  add('about.p3', 'All figures come from published international sources (WHO GHED, WHO Global Health Observatory, UN IGME) and the national strategies cited. National data can differ from these estimates; where they do, both are worth discussing. If you find an error, please report it: corrections are made promptly and dated in the source code history.', 'Tous les chiffres proviennent de sources internationales publiées (GHED de l’OMS, Observatoire mondial de la santé, UN IGME) et des stratégies nationales citées. Les données nationales peuvent différer de ces estimations ; le cas échéant, les deux méritent d’être discutées. Si vous constatez une erreur, merci de la signaler : les corrections sont apportées rapidement et datées dans l’historique du code source.');
  add('about.h5', 'About the author', 'À propos de l’auteur');
  add('about.bio', 'Mubay Pamimbo Alpha is a health data and digital health program manager with more than ten years of experience across Francophone and Anglophone Africa. For the DRC Ministry of Health, he designed and deployed a national GIS health-expenditure platform covering all 26 provinces, used for budget monitoring. He built a data-quality engine for CNSSAP, the national social security fund for DRC civil servants, that audits 1.8 million records in under two minutes. He also designs DHIS2-linked dashboards for health NGOs in the DRC, Nigeria and Kenya. He has led community health programs and maternal care evaluations funded by AFD and the EU, and ran a healthcare facility in Kinshasa as CEO. He holds the PMP certification, an Executive Master from the University of Liège and a Bachelor of Computer Engineering. He works in French and English.', 'Mubay Pamimbo Alpha est gestionnaire de programmes en données de santé et santé numérique, avec plus de dix ans d’expérience en Afrique francophone et anglophone. Pour le Ministère de la Santé de la RDC, il a conçu et déployé une plateforme SIG nationale de suivi des dépenses de santé couvrant les 26 provinces, utilisée pour le suivi budgétaire. Il a réalisé pour la CNSSAP, la caisse nationale de sécurité sociale des agents publics de l’État, un moteur de qualité des données qui audite 1,8 million d’enregistrements en moins de deux minutes. Il conçoit aussi des tableaux de bord reliés au DHIS2 pour des ONG de santé en RDC, au Nigéria et au Kenya. Il a dirigé des programmes de santé communautaire et des évaluations de la qualité des soins maternels financés par l’AFD et l’UE, et a dirigé une clinique à Kinshasa. Il est certifié PMP et titulaire d’un Executive Master de l’Université de Liège et d’une licence en génie informatique. Il travaille en français et en anglais.');
  add('about.disclose', 'Disclosure: the author builds DHIE independently, in a personal capacity. He also works as a part-time health data consultant (Meridian Health Advisory) and has delivered data systems for public and NGO clients in the DRC, including the Ministry of Health. DHIE is not commissioned or funded by any of them, and does not speak for them.', 'Déclaration d’intérêts : l’auteur réalise le DHIE de manière indépendante, à titre personnel. Il exerce par ailleurs comme consultant à temps partiel en données de santé (Meridian Health Advisory) et a réalisé des systèmes de données pour des clients publics et des ONG en RDC, dont le Ministère de la Santé. Le DHIE n’est ni commandé ni financé par l’un d’eux, et ne parle pas en leur nom.');
  add('about.h4', 'Methods and citation', 'Méthodes et citation');
  add('about.cite', 'Every rule and calculation is documented in the methods note. Cite as: Mubay Pamimbo, A. (2026). DHIE methods note: DRC health financing and outcomes benchmark (v1). Zenodo.', 'Chaque règle et chaque calcul sont documentés dans la note méthodologique. Citer : Mubay Pamimbo, A. (2026). DHIE methods note: DRC health financing and outcomes benchmark (v1). Zenodo.');
  add('foot.methods', 'Methods note (DOI)', 'Note méthodologique (DOI)');
  add('contact.ask', 'Request an analysis', 'Demander une analyse'); add('contact.fix', 'Report an error', 'Signaler une erreur');
  add('contact.subject', 'DHIE: analysis request', 'DHIE : demande d’analyse'); add('contact.fixSubject', 'DHIE: correction', 'DHIE : correction');
  add('lvl.high', 'Largest gap', 'Écart important'); add('lvl.medium', 'To watch', 'À suivre'); add('lvl.ok', 'Progress', 'Progrès');
  add('sec.targets.k', 'Targets', 'Cibles'); add('sec.targets.t', 'Distance to targets', 'Distance aux cibles');
  add('sec.targets.d', 'DRC’s latest value against policy benchmarks and the peer median. “At current pace” extends DRC’s trend over the last 10 years (growth rate for per-person figures, change per year for the others). “On track” means the benchmark is reached by {h}.', 'Dernière valeur de la RDC face aux repères de politique et à la médiane des pairs. « Au rythme actuel » prolonge la tendance des 10 dernières années (taux de croissance pour les montants par habitant, variation annuelle pour les autres). « En bonne voie » signifie que le repère est atteint d’ici {h}.');
  add('th.indicator', 'Indicator', 'Indicateur'); add('th.benchmark', 'Benchmark', 'Repère'); add('th.latest', 'DRC latest', 'Dernière valeur RDC'); add('th.gap', 'Gap', 'Écart');
  add('th.trend', 'Trend', 'Tendance'); add('th.reached', 'Reached at current pace', 'Atteint au rythme actuel'); add('th.status', 'Status', 'Statut');
  add('peerBench', 'Peer median ({grp})', 'Médiane des pairs ({grp})'); add('inYear', '{v} in {y}', '{v} en {y}');
  add('alreadyMet', 'Already met', 'Déjà atteint'); add('after2100', 'After 2100', 'Après 2100'); add('notOnTrend', 'Not on current trend', 'Pas avec la tendance actuelle');
  add('st.met', 'Met', 'Atteint'); add('st.on_track', 'On track for {h}', 'En bonne voie pour {h}'); add('st.off_track', 'Off track', 'En retard');
  add('st.stalled', 'Stalled', 'Stagnant'); add('st.worsening', 'Getting worse', 'En recul');
  add('unit.pts', 'pts', 'pts'); add('unit.pctyr', '%/yr', '%/an'); add('unit.ptsyr', 'pts/yr', 'pts/an'); add('unit.yr', '/yr', '/an');

  add('sec.sim.k', 'Scenarios', 'Scénarios'); add('sec.sim.t', 'Fiscal-space simulator', 'Simulateur d’espace budgétaire');
  add('sec.sim.d', 'How much could the government spend on health per person? It depends on three levers: economic growth, the size of the government budget, and the share of that budget that goes to health. Move the sliders; budget shares change gradually until the target year.', 'Combien l’État pourrait-il dépenser pour la santé par habitant ? Cela dépend de trois leviers : la croissance économique, la taille du budget de l’État et la part de ce budget consacrée à la santé. Déplacez les curseurs ; les parts budgétaires évoluent progressivement jusqu’à l’année cible.');
  add('sim.base', '{y}: government spending {gge} of GDP, of which {hs} on health = {pc} per person. Real GDP per person grew {g} a year over the previous decade.', '{y} : dépenses publiques de {gge} du PIB, dont {hs} pour la santé, soit {pc} par habitant. Le PIB réel par habitant a progressé de {g} par an au cours de la décennie précédente.');
  add('sim.g', 'Real GDP growth per person, per year', 'Croissance réelle du PIB par habitant, par an'); add('sim.ge', 'Government spending, % of GDP', 'Dépenses publiques, % du PIB');
  add('sim.hs', 'Health share of government spending', 'Part de la santé dans les dépenses publiques'); add('sim.sy', 'Target year', 'Année cible');
  add('sim.p.current', 'Current policy', 'Politique actuelle'); add('sim.p.abuja', 'Abuja 15%', 'Abuja 15 %'); add('sim.p.revenue', 'Budget +5 pts of GDP', 'Budget +5 pts de PIB'); add('sim.p.both', 'Both', 'Les deux');
  add('sim.t.pc', 'Per person in {y}', 'Par habitant en {y}'); add('sim.t.pcs', 'current trend {v}', 'tendance actuelle {v}');
  add('sim.t.gdp', 'Share of GDP in {y}', 'Part du PIB en {y}'); add('sim.t.gdps', 'benchmark 5%', 'repère 5 %');
  add('sim.t.extra', 'Extra public money in {y}', 'Ressources publiques supplémentaires en {y}'); add('sim.t.extras', 'vs current trend, per year', 'par rapport à la tendance, par an');
  add('sim.t.reach', 'Reaches today’s peer median', 'Atteint la médiane actuelle des pairs'); add('sim.t.reachs', 'current trend: {v}', 'tendance actuelle : {v}');
  add('sim.notBy', 'Not by {y}', 'Pas avant {y}'); add('sim.notByLower', 'not by {y}', 'pas avant {y}');
  add('sim.lg.scen', 'Scenario', 'Scénario'); add('sim.lg.base', 'Current trend (growth continues, budget shares unchanged)', 'Tendance actuelle (croissance poursuivie, parts budgétaires inchangées)');
  add('sim.lg.peer', 'Peer median today', 'Médiane actuelle des pairs'); add('sim.peerToday', 'Peer median today {v}', 'Médiane actuelle des pairs {v}');
  add('sim.tip.scen', 'Scenario', 'Scénario'); add('sim.tip.base', 'Current trend', 'Tendance actuelle'); add('sim.tip.gdp', 'Scenario, % of GDP', 'Scénario, % du PIB'); add('sim.tip.total', 'Scenario total', 'Total du scénario');
  add('sim.note', 'Constant {y} US$. Population grows at its rate over the last decade. The peer median is held at today’s level, although peers will also grow, so the dates are optimistic. This is an illustration of fiscal space, not a forecast.', 'Dollars constants de {y}. La population croît à son rythme de la dernière décennie. La médiane des pairs est maintenue à son niveau actuel, alors que les pairs progresseront aussi : les dates sont donc optimistes. Il s’agit d’une illustration de l’espace budgétaire, pas d’une prévision.');
  add('sim.aria', 'Projected government health spending per person: scenario compared with the current trend', 'Dépenses publiques de santé par habitant projetées : scénario comparé à la tendance actuelle');

  add('sec.out.k', 'Outcomes', 'Résultats de santé'); add('sec.out.t', 'Coverage and outcomes: what the spending buys', 'Couverture et résultats : ce que la dépense permet d’obtenir');
  add('sec.out.d', 'Health service coverage, mortality and financial protection from the WHO Global Health Observatory, set against government health spending. Values are medians over {win}, or the latest survey for survey-based indicators.', 'Couverture des services de santé, mortalité et protection financière (Observatoire mondial de la santé de l’OMS), mises en regard des dépenses publiques de santé. Valeurs médianes sur {win}, ou dernière enquête pour les indicateurs issus d’enquêtes.');
  add('out.sel', 'Outcome indicator', 'Indicateur de résultat');
  add('out.h.scatter', '{o} vs government health spending per person', '{o} et dépenses publiques de santé par habitant');
  add('out.h.trend', '{o}: DRC against the peer range', '{o} : la RDC face à l’éventail des pairs');
  add('out.fit', 'At DRC’s level of government health spending, African countries in this data typically show {e}; DRC shows {a}.', 'Au niveau de dépenses publiques de santé de la RDC, les pays africains de ces données affichent en général {e} ; la RDC affiche {a}.');
  add('out.cav.weak', 'Weak indicator: the crude death rate mostly reflects a population’s age structure (young populations have low rates), so it says little about the health system.', 'Indicateur fragile : le taux brut de mortalité reflète surtout la structure par âge (les populations jeunes ont des taux faibles) et renseigne peu sur le système de santé.');
  add('out.cav.sparse', 'Survey-based: each country has only a few years, so the latest survey up to the end of the window is used (year shown). Very low values in poor countries can mean people go without care rather than being protected.', 'Issu d’enquêtes : chaque pays ne dispose que de quelques années ; la dernière enquête disponible jusqu’à la fin de la période est utilisée (année indiquée). Des valeurs très basses dans les pays pauvres peuvent signifier que les gens renoncent aux soins plutôt qu’ils ne sont protégés.');
  add('out.src.db', 'Source: WHO Global Health Observatory, updated {d} ({f}).', 'Source : Observatoire mondial de la santé (OMS), mis à jour le {d} ({f}).');
  add('out.src.static', 'Source: WHO Global Health Observatory (built-in copy).', 'Source : Observatoire mondial de la santé (OMS), copie intégrée.');
  add('out.score', 'Outcomes scorecard', 'Tableau de bord des résultats');
  add('th.cmp', 'Comparison country', 'Pays de comparaison'); add('th.peerMed', 'Peer median', 'Médiane des pairs'); add('th.mid50', 'Middle 50% of peers', '50 % centraux des pairs');
  add('th.rankBest', 'DRC rank (1 = best)', 'Rang RDC (1 = meilleur)'); add('th.expected', 'Expected for DRC’s spending', 'Attendu pour la dépense de la RDC'); add('th.sdg', 'SDG target', 'Cible ODD');
  add('of', '{r} of {n}', '{r} sur {n}'); add('weakTitle', 'Weak indicator: mostly reflects age structure', 'Indicateur fragile : reflète surtout la structure par âge');
  add('out.note', '“Expected for DRC’s spending” is the value the cross-country trend predicts at DRC’s level of government health spending per person. Outcomes also depend on income, conflict, education and much else, so treat it as a rough reference, not a verdict.', '« Attendu pour la dépense de la RDC » est la valeur prédite par la tendance entre pays au niveau de dépenses publiques de santé par habitant de la RDC. Les résultats dépendent aussi du revenu, des conflits, de l’éducation et de bien d’autres facteurs : c’est un repère approximatif, pas un verdict.');
  add('out.aria', '{o} against government health spending per person, with DRC highlighted', '{o} selon les dépenses publiques de santé par habitant, RDC en évidence');

  add('sec.trend.k', 'Trends', 'Tendances'); add('sec.trend.t', 'DRC against the peer range, {span}', 'La RDC face à l’éventail des pairs, {span}');
  add('trend.title', '{ind}, DRC vs {grp}', '{ind}, RDC et pays {grp}');
  add('trend.d', 'The band is the middle half of peers (25th to 75th percentile); DRC is not counted among its peers.', 'La bande représente la moitié centrale des pairs (25e à 75e centile) ; la RDC n’est pas comptée parmi ses pairs.');
  add('trend.thin', 'Fewer than 5 peers with data in {years} (hollow points): read those years with caution.', 'Moins de 5 pairs avec données en {years} (points creux) : à interpréter avec prudence.');
  add('trend.full', 'At least 5 peers with data in every year.', 'Au moins 5 pairs avec données chaque année.');
  add('trend.dq', 'DRC: {d} of {n} years documented in WHO’s metadata (solid points); hollow points are WHO estimates.', 'RDC : {d} années sur {n} documentées dans les métadonnées de l’OMS (points pleins) ; les points creux sont des estimations de l’OMS.');
  add('trend.aria', '{ind}: DRC compared with the peer median and middle 50% of peers, {a} to {b}', '{ind} : la RDC comparée à la médiane et aux 50 % centraux des pairs, de {a} à {b}');

  add('sec.cmp.k', 'Comparisons', 'Comparaisons');
  add('gap.t', 'Funding gap to the peer median', 'Écart de financement avec la médiane des pairs');
  add('gap.d', 'Government health spending per person, median of {win}, times DRC’s 2023 population', 'Dépenses publiques de santé par habitant, médiane sur {win}, multipliées par la population de la RDC en 2023');
  add('gap.short', 'Matching the {grp} median would take about {v} more government health spending a year.', 'Rejoindre la médiane des pays {grp} demanderait environ {v} de dépenses publiques de santé supplémentaires par an.');
  add('gap.none', 'DRC government health spending per person is at or above the {grp} median, so there is no gap to close.', 'Les dépenses publiques de santé par habitant de la RDC atteignent ou dépassent la médiane des pays {grp} : il n’y a pas d’écart à combler.');
  add('rank.t', 'Where DRC ranks, {win} median', 'Classement de la RDC, médiane {win}');
  add('rank.d', '{ind}, DRC and {grp} peers{plus}, highest first', '{ind}, RDC et pays {grp}{plus}, du plus élevé au plus bas');
  add('rank.plus', ' (plus {c})', ' (et {c})');
  add('inc.t', 'Spending for its income level', 'Dépenses au regard du niveau de revenu');
  add('inc.d', '{ind} against GDP per person ({y} US$, log scale), {win} medians. The dashed line is the trend across all African countries in the data (41, fewer with documented years only).', '{ind} selon le PIB par habitant ($ US de {y}, échelle logarithmique), médianes {win}. La ligne pointillée est la tendance entre tous les pays africains des données (41, moins avec les années documentées seulement).');
  add('inc.s', 'At DRC’s income level the trend predicts {e}; DRC’s actual value is {a}, or {p} of that.', 'Au niveau de revenu de la RDC, la tendance prédit {e} ; la valeur réelle de la RDC est de {a}, soit {p} de ce niveau.');
  add('inc.aria', '{ind} against GDP per person for African countries, with DRC highlighted', '{ind} selon le PIB par habitant des pays africains, RDC en évidence');
  add('mix.t', 'Who pays for health, {win}', 'Qui paie la santé, {win}');
  add('mix.d', 'Share of current health spending by source. The peer row uses each share’s median across peers, rescaled to add to 100%.', 'Répartition des dépenses courantes de santé par source. La ligne des pairs utilise la médiane de chaque part, ramenée à un total de 100 %.');
  add('mix.aria', 'Health spending by source for DRC and peers', 'Dépenses de santé par source, RDC et pairs');
  add('rankAria', 'Ranking of DRC and peers by {ind}', 'Classement de la RDC et des pairs selon {ind}');
  add('score.t', 'Scorecard: all indicators, {win} median', 'Tableau de bord : tous les indicateurs, médiane {win}');
  add('score.d', 'Green: DRC is on the better side of the peer median. Red: on the worse side. External share and total government spending have no colour, as more is neither good nor bad in itself.', 'Vert : la RDC est du bon côté de la médiane des pairs. Rouge : du mauvais côté. La part extérieure et les dépenses publiques totales ne sont pas colorées, car un niveau plus élevé n’est en soi ni bon ni mauvais.');
  add('th.drc', 'DRC', 'RDC'); add('th.p25', '25th pct', '25e centile'); add('th.p75', '75th pct', '75e centile'); add('th.rank', 'DRC rank', 'Rang RDC'); add('th.of', 'Of', 'Sur'); add('th.range', 'DRC in the peer range', 'La RDC parmi les pairs');
  add('scoreAria', 'DRC {d} against peer middle 50% {a} to {b}', 'RDC {d} face aux 50 % centraux des pairs {a} à {b}');
  add('chg.t', 'Change since before COVID-19', 'Évolution depuis avant la COVID-19');
  add('chg.d', 'Median of {post} minus median of 2017–2019. Per-person figures change in constant {y} US$; shares change in percentage points.', 'Médiane {post} moins médiane 2017–2019. Les montants par habitant varient en dollars constants de {y} ; les parts en points de pourcentage.');
  add('th.pre', 'DRC 2017–19', 'RDC 2017–19'); add('th.post', 'DRC {p}', 'RDC {p}'); add('th.chg', 'DRC change', 'Évolution RDC'); add('th.peerChg', 'Peer median change', 'Évolution médiane des pairs'); add('th.cmpChg', 'Comparison country change', 'Évolution pays de comparaison');

  add('sec.data.k', 'Data', 'Données'); add('dl.t', 'Download the data as CSV', 'Télécharger les données (CSV)');
  add('dl.d', 'Each file reflects the filters set above. The full panel is the cleaned GHED extract behind every chart.', 'Chaque fichier reflète les filtres choisis. Le panel complet est l’extrait nettoyé de la GHED derrière tous les graphiques.');
  add('dl.panel', 'Full panel (41 countries, {span})', 'Panel complet (41 pays, {span})'); add('dl.series', 'Trend', 'Tendance'); add('dl.snapshot', 'Scorecard', 'Tableau de bord');
  add('dl.ranking', 'Ranking', 'Classement'); add('dl.income', 'Income comparison', 'Comparaison selon le revenu'); add('dl.mix', 'Financing mix', 'Sources de financement');
  add('dl.change', 'Change since pre-COVID', 'Évolution depuis 2017–2019'); add('dl.targets', 'Distance to targets', 'Distance aux cibles'); add('dl.simulation', 'Simulator scenario', 'Scénario du simulateur');
  add('dl.findings', 'Findings', 'Constats'); add('dl.outcomes', 'Outcomes scorecard', 'Résultats de santé'); add('dl.outcome_scatter', 'Outcome vs spending', 'Résultat et dépense');

  add('notes.summary', 'Definitions, peer groups and data notes', 'Définitions, groupes de comparaison et notes sur les données');
  const notes = [
    ['Source:', 'WHO Global Health Expenditure Database, release {release}. Per-person figures are in constant {y} US$. {prelim}', 'Source :', 'Base de données mondiale sur les dépenses de santé de l’OMS (GHED), édition {release}. Les montants par habitant sont en dollars constants de {y}. {prelim}'],
    ['Government health spending', 'is domestic general government spending on health (GGHE-D), excluding donor money channelled through government. External is all donor funding. Out-of-pocket is what households pay at the point of care.', 'Les dépenses publiques de santé', 'sont les dépenses intérieures des administrations publiques pour la santé (GGHE-D), hors fonds des bailleurs transitant par l’État. Le financement extérieur regroupe tous les financements des bailleurs. Les paiements directs sont ce que les ménages paient au moment des soins.'],
    ['Comparison country', 'can be any of the 40 other African countries in the data. It is shown alongside DRC and is not removed from its peer group.', 'Le pays de comparaison', 'peut être n’importe lequel des 40 autres pays africains des données. Il est affiché à côté de la RDC et reste dans son groupe de comparaison.'],
    ['Low-income Africa:', 'WHO Africa region countries in the World Bank low-income group as of 2021 (19 peers). Somalia and Sudan are in WHO’s Eastern Mediterranean region, so they are not included.', 'Afrique à faible revenu :', 'pays de la région Afrique de l’OMS classés à faible revenu par la Banque mondiale en 2021 (19 pairs). La Somalie et le Soudan relèvent de la région Méditerranée orientale de l’OMS et ne sont donc pas inclus.'],
    ['EAC:', 'Burundi, Kenya, Rwanda, Somalia, South Sudan, Tanzania, Uganda.', 'EAC :', 'Burundi, Kenya, Ouganda, Rwanda, Somalie, Soudan du Sud, Tanzanie.'],
    ['SADC:', 'Angola, Botswana, Comoros, Eswatini, Lesotho, Madagascar, Malawi, Mauritius, Mozambique, Namibia, Seychelles, South Africa, Tanzania, Zambia, Zimbabwe. The richer members pull this median well above DRC’s level.', 'SADC :', 'Afrique du Sud, Angola, Botswana, Comores, Eswatini, Lesotho, Madagascar, Malawi, Maurice, Mozambique, Namibie, Seychelles, Tanzanie, Zambie, Zimbabwe. Les membres plus riches tirent cette médiane bien au-dessus du niveau de la RDC.'],
    ['ECCAS:', 'Angola, Burundi, Cameroon, CAR, Chad, Congo, Equatorial Guinea, Gabon, Rwanda, São Tomé and Príncipe.', 'CEEAC :', 'Angola, Burundi, Cameroun, Congo, Gabon, Guinée équatoriale, République centrafricaine, Rwanda, Sao Tomé-et-Principe, Tchad.'],
    ['Fragile & conflict-affected (selected):', 'Burkina Faso, Burundi, Cameroon, CAR, Chad, Ethiopia, Mali, Mozambique, Niger, Nigeria, Somalia, South Sudan, Sudan. This is an analyst’s selection, not an official list.', 'États fragiles et touchés par un conflit (sélection) :', 'Burkina Faso, Burundi, Cameroun, Éthiopie, Mali, Mozambique, Niger, Nigéria, République centrafricaine, Somalie, Soudan, Soudan du Sud, Tchad. Il s’agit d’une sélection d’analyste, pas d’une liste officielle.'],
    ['Targets:', 'Abuja Declaration (2001): 15% of government spending on health. Government health spending of at least 5% of GDP (Chatham House 2014; McIntyre, Meheus and Røttingen 2017). Out-of-pocket payments below 15–20% of health spending, the level below which catastrophic spending tends to be rare (WHO World Health Report 2010). These are benchmarks for discussion, not legal obligations.', 'Cibles :', 'Déclaration d’Abuja (2001) : 15 % des dépenses publiques consacrées à la santé. Dépenses publiques de santé d’au moins 5 % du PIB (Chatham House 2014 ; McIntyre, Meheus et Røttingen 2017). Paiements directs inférieurs à 15–20 % des dépenses de santé, seuil en dessous duquel les dépenses catastrophiques deviennent rares (Rapport sur la santé dans le monde 2010, OMS). Ce sont des repères de discussion, pas des obligations juridiques.'],
    ['Derived indicators:', 'government health spending as % of GDP = health spending % of GDP × government share of health spending; government spending (all sectors) as % of GDP = that figure ÷ health share of government spending. Both are exact identities in GHED.', 'Indicateurs dérivés :', 'dépenses publiques de santé en % du PIB = dépenses de santé en % du PIB × part de l’État dans les dépenses de santé ; dépenses publiques totales en % du PIB = ce chiffre ÷ part de la santé dans les dépenses publiques. Ce sont des identités exactes dans la GHED.'],
    ['Simulator:', 'government health spending per person = GDP per person × government spending/GDP × health share, calibrated on DRC’s latest actual value. Budget shares move linearly from today’s level to the chosen level by the target year.', 'Simulateur :', 'dépenses publiques de santé par habitant = PIB par habitant × dépenses publiques/PIB × part de la santé, calibré sur la dernière valeur observée de la RDC. Les parts budgétaires évoluent linéairement du niveau actuel au niveau choisi jusqu’à l’année cible.'],
    ['Coverage and outcomes', 'come from the WHO Global Health Observatory: UHC service coverage index (SDG 3.8.1); maternal mortality ratio (SDG 3.1.1); under-5 mortality (SDG 3.2.1, UN IGME 2025 estimates: the both-sexes rate is derived from UN IGME’s male and female estimates weighted by births, 1.03 boys per girl, which changes values by under 0.2% across plausible ratios); mortality aged 5–14; adult mortality (probability of dying between 15 and 60); population with catastrophic health spending above 10% and 25% of household budget (SDG 3.8.2, survey-based); crude death rate (shown for completeness, but mostly a reflection of age structure). Only national totals and observed years are used; WHO projections are left out. Mortality estimates are modelled and have wide uncertainty ranges.', 'Couverture et résultats', 'proviennent de l’Observatoire mondial de la santé de l’OMS : indice de couverture des services de la CSU (ODD 3.8.1) ; taux de mortalité maternelle (ODD 3.1.1) ; mortalité des moins de 5 ans (ODD 3.2.1, estimations UN IGME 2025 : le taux pour les deux sexes est dérivé des estimations masculines et féminines pondérées par les naissances, 1,03 garçon par fille, ce qui modifie les valeurs de moins de 0,2 % selon les rapports plausibles) ; mortalité des 5–14 ans ; mortalité adulte (probabilité de décéder entre 15 et 60 ans) ; population confrontée à des dépenses de santé catastrophiques supérieures à 10 % et 25 % du budget du ménage (ODD 3.8.2, enquêtes) ; taux brut de mortalité (présenté par souci d’exhaustivité, mais surtout lié à la structure par âge). Seuls les totaux nationaux et les années observées sont utilisés ; les projections de l’OMS sont exclues. Les estimations de mortalité sont modélisées et comportent de larges marges d’incertitude.'],
    ['SDG targets:', 'maternal mortality below 70 per 100,000 live births (SDG 3.1) and under-5 mortality of 25 per 1,000 or lower (SDG 3.2), both by 2030. The 3.1 target is a global average, so it is a demanding benchmark for an individual high-burden country.', 'Cibles des ODD :', 'mortalité maternelle inférieure à 70 pour 100 000 naissances vivantes (ODD 3.1) et mortalité des moins de 5 ans de 25 pour 1 000 ou moins (ODD 3.2), toutes deux d’ici 2030. La cible 3.1 est une moyenne mondiale : c’est un repère exigeant pour un pays à forte charge.'],
    ['Documented years only', 'keeps country-years that WHO’s metadata marks as documented or partially documented. Peer counts become thin after 2020, with none for SADC in 2022–2023, so the default uses all years.', 'Années documentées seulement', 'conserve les années que les métadonnées de l’OMS indiquent comme documentées ou partiellement documentées. Le nombre de pairs devient faible après 2020 (aucun pour la SADC en 2022–2023) ; par défaut, toutes les années sont utilisées.'],
    ['Cleaning:', 'where the health share of government spending repeats exactly for four or more years (carried forward by WHO), those years are treated as missing. This applies to DRC for 2000–2010. A missing external share is treated as 0.', 'Nettoyage :', 'lorsque la part de la santé dans les dépenses publiques se répète à l’identique pendant quatre ans ou plus (valeur reconduite par l’OMS), ces années sont traitées comme manquantes. C’est le cas de la RDC pour 2000–2010. Une part extérieure manquante est traitée comme nulle.'],
    ['Budget allocation and executed spending:', 'the PNDS-PS 2024–2033 reports that about 10% of the state budget is allocated to health and that less than 60% of public health resources are executed. WHO GHED records what was actually spent (about 4% of government spending in recent years). The two figures measure different stages of the budget cycle; the difference between them is itself a subject for dialogue.', 'Allocation budgétaire et dépenses exécutées :', 'le PNDS-PS 2024–2033 indique qu’environ 10 % du budget de l’État sont alloués à la santé et que moins de 60 % des ressources publiques de santé sont exécutées. La GHED de l’OMS enregistre ce qui a effectivement été dépensé (environ 4 % des dépenses publiques ces dernières années). Les deux chiffres mesurent des étapes différentes du cycle budgétaire ; l’écart entre eux est en soi un sujet de dialogue.'],
    ['National commitments:', 'PSN-CSU 2021–2030: raise the UHC service coverage index from 41.5 to 60, halve maternal and under-5 mortality, reduce catastrophic health spending by 40%, and raise health financing from all sources from US$22 per person (2019) to US$64 (2030). PNDS-PS 2024–2033: maternal mortality below 70 and under-5 mortality of 25 by 2030, crude death rate from 10 to 7 per 1,000 by 2033, and health insurance for at least 50% of the population by 2033 (under 7% prepayment today). Halving targets are applied to the 2019 values of the WHO and UN IGME series shown here, which differ from survey values cited in the plans (for example, the PNDS uses a maternal mortality baseline of 843 from the 2024 DHS). The US$64 target is compared with spending in constant 2023 US$. Insurance coverage and catastrophic spending are not tracked here because recent data are not available.', 'Engagements nationaux :', 'PSN-CSU 2021–2030 : porter l’indice de couverture des services de la CSU de 41,5 à 60, diviser par deux la mortalité maternelle et celle des moins de 5 ans, réduire de 40 % les dépenses de santé catastrophiques, et faire passer le financement de la santé toutes sources confondues de 22 $ US par habitant (2019) à 64 $ US (2030). PNDS-PS 2024–2033 : mortalité maternelle inférieure à 70 et mortalité des moins de 5 ans de 25 d’ici 2030, taux brut de mortalité de 10 à 7 pour 1 000 d’ici 2033, et assurance maladie pour au moins 50 % de la population d’ici 2033 (moins de 7 % de prépaiement aujourd’hui). Les cibles de réduction de moitié sont appliquées aux valeurs 2019 des séries OMS et UN IGME présentées ici, qui diffèrent des valeurs d’enquête citées dans les plans (par exemple, le PNDS retient une mortalité maternelle de référence de 843, EDS 2024). La cible de 64 $ US est comparée aux dépenses en dollars constants de 2023. La couverture par l’assurance et les dépenses catastrophiques ne sont pas suivies ici faute de données récentes.'],
    ['Funding gap:', '(peer median − DRC), in government health spending per person, multiplied by DRC’s 2023 population. This is an illustration, not a costed target.', 'Écart de financement :', '(médiane des pairs − RDC), en dépenses publiques de santé par habitant, multiplié par la population de la RDC en 2023. C’est une illustration, pas une cible chiffrée.']
  ];
  notes.forEach((n, i) => { add(`note.${i}.h`, n[0], n[2]); add(`note.${i}.t`, n[1], n[3]); });
  D.noteCount = notes.length;

  // ---------- Footer, banners, data source ----------
  add('foot.about', 'Benchmarks the Democratic Republic of the Congo’s health financing and outcomes against African peers. Part of the DRC Health Intelligence Engine.', 'Compare le financement et les résultats de santé de la République démocratique du Congo à ceux de pays africains. Un volet du DRC Health Intelligence Engine.');
  add('foot.sources', 'Sources', 'Sources'); add('foot.sites', 'Site', 'Site'); add('foot.admin', 'Data admin', 'Administration des données');
  add('foot.src1', 'WHO Global Health Expenditure Database', 'Base GHED de l’OMS'); add('foot.src2', 'WHO Global Health Observatory', 'Observatoire mondial de la santé (OMS)'); add('foot.src3', 'UN IGME child mortality estimates', 'Estimations de mortalité infantile UN IGME');
  add('foot.code', 'Source code', 'Code source'); add('foot.notes', 'Definitions and notes', 'Définitions et notes');
  add('src.live', 'database, published {d}', 'base de données, publiée le {d}'); add('src.preview', 'database, draft preview', 'base de données, aperçu du brouillon'); add('src.static', 'built-in copy, updated {d}', 'copie intégrée, mise à jour le {d}');
  add('prelim', '{y} is preliminary and left out.', '{y} est provisoire et exclu.');
  add('banner.preview', 'Preview of “{l}” ({s}). Only team members can see this. ', 'Aperçu de « {l} » ({s}). Seuls les membres de l’équipe peuvent le voir. ');
  add('banner.back', 'Back to the published version', 'Revenir à la version publiée');
  add('banner.fallback', '{m} Showing the published version instead.', '{m} La version publiée est affichée à la place.');
  add('banner.signin', 'Sign in on the admin page to preview a draft.', 'Connectez-vous sur la page d’administration pour prévisualiser un brouillon.');
  add('banner.nodraft', 'This draft could not be opened. It may have been deleted, or your account is not on the team.', 'Ce brouillon n’a pas pu être ouvert. Il a peut-être été supprimé, ou votre compte ne fait pas partie de l’équipe.');

  // ---------- Findings ----------
  const F = [
    ['priority.t', 'Health’s share of the government budget', 'La part de la santé dans le budget de l’État'],
    ['priority.e', 'Executed government spending on health was {hs} of total government spending in {y} (WHO GHED), against the Abuja commitment of 15% and a {grp} median of {med}. The PNDS 2024–2033 reports an allocation of about 10% and execution of public health resources below 60%. {pace}', 'Les dépenses publiques de santé exécutées représentaient {hs} des dépenses publiques totales en {y} (GHED de l’OMS), contre l’engagement d’Abuja de 15 % et une médiane de {med} pour les pays {grp}. Le PNDS 2024–2033 fait état d’une allocation d’environ 10 % et d’une exécution des ressources publiques de santé inférieure à 60 %. {pace}'],
    ['priority.q', 'Which stages of the budget cycle, from allocation to disbursement, account for most of the gap between the 10% allocated and the share actually spent, and which could be addressed first?', 'Quelles étapes du cycle budgétaire, de l’allocation au décaissement, expliquent l’essentiel de l’écart entre les 10 % alloués et la part effectivement dépensée, et lesquelles pourraient être traitées en premier ?'],
    ['fiscal.t', 'The size of the overall government budget', 'La taille du budget global de l’État'],
    ['fiscal.e', 'Government spends {gge} of GDP across all sectors (median over {win}), against a {grp} median of {med}. With a small overall budget, even a larger health share buys relatively little.', 'L’État dépense {gge} du PIB tous secteurs confondus (médiane {win}), contre une médiane de {med} pour les pays {grp}. Avec un budget global réduit, même une part santé plus élevée reste modeste en valeur.'],
    ['fiscal.q', 'How could revenue mobilisation, including health taxes, widen the space for health within the overall budget?', 'Comment la mobilisation des recettes, y compris les taxes de santé, pourrait-elle élargir l’espace consacré à la santé dans le budget global ?'],
    ['gdp.t', 'Public health spending relative to GDP', 'Les dépenses publiques de santé rapportées au PIB'],
    ['gdp.e', 'Government health spending was {v} of GDP in {y}, against a 5% benchmark often used in the literature. {pace}', 'Les dépenses publiques de santé représentaient {v} du PIB en {y}, contre un repère de 5 % souvent utilisé dans la littérature. {pace}'],
    ['gdp.q', 'Is 5% of GDP a useful long-term reference for the medium-term expenditure framework, and what interim milestones would be realistic?', 'Un niveau de 5 % du PIB est-il une référence utile à long terme pour le cadre de dépenses à moyen terme, et quels jalons intermédiaires seraient réalistes ?'],
    ['oop.t', 'What households pay at the point of care', 'Ce que les ménages paient au moment des soins'],
    ['oop.e', 'Out-of-pocket payments were {v} of health spending in {y}, against a 20% benchmark and a {grp} median of {med}. The PNDS aims to cover at least half the population with health insurance by 2033, from under 7% prepayment today.', 'Les paiements directs représentaient {v} des dépenses de santé en {y}, contre un repère de 20 % et une médiane de {med} pour les pays {grp}. Le PNDS vise à couvrir au moins la moitié de la population par l’assurance maladie d’ici 2033, contre moins de 7 % de prépaiement aujourd’hui.'],
    ['oop.q', 'Which pooling and exemption mechanisms are expected to reduce direct payments fastest, and how will their effect on households be measured?', 'Quels mécanismes de mutualisation et d’exemption devraient réduire le plus vite les paiements directs, et comment leur effet sur les ménages sera-t-il mesuré ?'],
    ['donor.t', 'Reliance on external funding', 'Le recours aux financements extérieurs'],
    ['donor.e', 'External sources funded {v} of health spending (median over {win}), against a {grp} median of {med}.', 'Les sources extérieures ont financé {v} des dépenses de santé (médiane {win}), contre une médiane de {med} pour les pays {grp}.'],
    ['donor.q', 'Which programmes are most exposed to changes in external funding, and what transition or co-financing arrangements are planned?', 'Quels programmes sont les plus exposés à une évolution des financements extérieurs, et quels arrangements de transition ou de cofinancement sont prévus ?'],
    ['income.t', 'Public health spending relative to national income', 'Les dépenses publiques de santé au regard du revenu national'],
    ['income.e', 'Given its GDP per person, African countries in this data would typically show about {e} of government health spending per person; DRC shows {a} ({p} of that).', 'Compte tenu de son PIB par habitant, les pays africains de ces données afficheraient en général environ {e} de dépenses publiques de santé par habitant ; la RDC affiche {a} ({p} de ce niveau).'],
    ['income.q', 'How much of this difference reflects budget priority, and how much the state’s capacity to raise revenue?', 'Quelle part de cet écart tient à la priorité budgétaire, et quelle part à la capacité de l’État à mobiliser des recettes ?'],
    ['uhc.t', 'Service coverage', 'La couverture des services'],
    ['uhc.e', 'DRC’s UHC service coverage index is {v} out of 100 ({y}){since}; the {grp} median is {med}, and the PSN-CSU aims for 60 by 2030.{eff}', 'L’indice de couverture des services de la CSU de la RDC est de {v} sur 100 ({y}){since} ; la médiane des pays {grp} est de {med}, et le PSN-CSU vise 60 d’ici 2030.{eff}'],
    ['uhc.same', ', unchanged since 2015', ', inchangé depuis 2015'], ['uhc.up', ', up {d} points since 2015', ', en hausse de {d} points depuis 2015'], ['uhc.down', ', down {d} points since 2015', ', en baisse de {d} points depuis 2015'],
    ['uhc.effOk', ' Given its government health spending, African countries in this data typically reach about {e}: DRC achieves at least the coverage its spending level would predict.', ' Au vu de ses dépenses publiques de santé, les pays africains de ces données atteignent en général environ {e} : la RDC obtient au moins la couverture que son niveau de dépense laisserait prévoir.'],
    ['uhc.effLow', ' Given its government health spending, African countries in this data typically reach about {e}, so coverage is below what the spending level would predict.', ' Au vu de ses dépenses publiques de santé, les pays africains de ces données atteignent en général environ {e} : la couverture est inférieure à ce que le niveau de dépense laisserait prévoir.'],
    ['uhc.qOk', 'If coverage already matches what current spending buys, what level and mix of additional funding would be needed to reach 60 by 2030?', 'Si la couverture correspond déjà à ce que permet la dépense actuelle, quel niveau et quelle composition de financements supplémentaires faudrait-il pour atteindre 60 d’ici 2030 ?'],
    ['uhc.qLow', 'Where do resources fall short between the budget and the health facility: staffing, medicines, or the flow of funds?', 'Où les ressources font-elles défaut entre le budget et la formation sanitaire : personnel, médicaments ou circulation des fonds ?'],
    ['mmr.t', 'Maternal mortality: falling, still far from the targets', 'Mortalité maternelle : en baisse, encore loin des cibles'],
    ['mmr.e', 'Maternal mortality is about {v} per 100,000 live births (median over {win}){since}, against the SDG and PNDS target of under 70 by 2030 and a {grp} median of {med}. DRC ranks {r} of {n} (1 = lowest mortality).', 'La mortalité maternelle est d’environ {v} pour 100 000 naissances vivantes (médiane {win}){since}, contre la cible de l’ODD et du PNDS inférieure à 70 d’ici 2030 et une médiane de {med} pour les pays {grp}. La RDC se classe {r}e sur {n} (1 = mortalité la plus faible).'],
    ['mmr.since', ', down from {v} in 2015', ', contre {v} en 2015'],
    ['mmr.q', 'Which interventions in the PNDS are expected to carry most of the remaining reduction, and are they funded in the budget?', 'Quelles interventions du PNDS devraient porter l’essentiel de la baisse restante, et sont-elles financées dans le budget ?'],
    ['u5.t', 'Child mortality', 'La mortalité des enfants'],
    ['u5.e', 'Under-5 mortality is about {v} per 1,000 live births ({y}){since}: roughly one child in {k} dies before age five. The SDG and PNDS target is 25 by 2030 and the {grp} median is {med}; DRC ranks {r} of {n} (1 = lowest).', 'La mortalité des moins de 5 ans est d’environ {v} pour 1 000 naissances vivantes ({y}){since} : environ un enfant sur {k} meurt avant cinq ans. La cible de l’ODD et du PNDS est de 25 d’ici 2030 et la médiane des pays {grp} est de {med} ; la RDC se classe {r}e sur {n} (1 = la plus faible).'],
    ['u5.since', ', against {v} in 2015', ', contre {v} en 2015'],
    ['u5.q', 'What explains the slow decline since 2015, and which interventions in the PNDS are best placed to accelerate it?', 'Qu’est-ce qui explique la lenteur de la baisse depuis 2015, et quelles interventions du PNDS sont les mieux placées pour l’accélérer ?'],
    ['finprot.t', 'Financial protection data', 'Les données sur la protection financière'],
    ['finprot.e', 'The latest catastrophic health spending figure for DRC is from {y} ({v} of the population spending over 25% of their budget on health). The PSN-CSU aims to reduce catastrophic spending by 40% by 2030. Very low values in poor countries can reflect people going without care rather than good protection.', 'Le dernier chiffre de dépenses de santé catastrophiques pour la RDC date de {y} ({v} de la population consacrant plus de 25 % de son budget à la santé). Le PSN-CSU vise une réduction de 40 % des dépenses catastrophiques d’ici 2030. Des valeurs très basses dans les pays pauvres peuvent traduire un renoncement aux soins plutôt qu’une bonne protection.'],
    ['finprot.q', 'How will progress on the PSN-CSU target for catastrophic spending be measured, and when is the next household survey with a health spending module expected?', 'Comment les progrès vers la cible du PSN-CSU sur les dépenses catastrophiques seront-ils mesurés, et quand la prochaine enquête auprès des ménages avec un module sur les dépenses de santé est-elle prévue ?'],
    ['progress.t', 'Gains to build on', 'Des acquis sur lesquels s’appuyer'],
    ['progress.gov', 'Government health spending per person rose from {a} in 2015 to {b} in {y}.', 'Les dépenses publiques de santé par habitant sont passées de {a} en 2015 à {b} en {y}.'],
    ['progress.mmr', 'Maternal mortality fell from {a} to {b} per 100,000 live births between 2015 and {y}, a {p} decline.', 'La mortalité maternelle est passée de {a} à {b} pour 100 000 naissances vivantes entre 2015 et {y}, soit une baisse de {p}.'],
    ['progress.uhc', 'Service coverage is at least what the country’s spending level would predict.', 'La couverture des services est au moins au niveau que laisserait prévoir la dépense du pays.'],
    ['progress.free', 'National policy has also moved: compulsory health insurance was established in law, and free delivery care began in Kinshasa in October 2023.', 'Les politiques nationales ont également progressé : l’assurance maladie obligatoire a été instituée par la loi, et la gratuité des accouchements a démarré à Kinshasa en octobre 2023.'],
    ['progress.q', 'Which of these gains can be protected and extended under the PNDS 2024–2033?', 'Lesquels de ces acquis peuvent être préservés et étendus dans le cadre du PNDS 2024–2033 ?'],
    ['pace.y', 'At the current pace it would be reached around {y}.', 'Au rythme actuel, elle serait atteinte vers {y}.'],
    ['pace.never', 'At the current pace it would not be reached before 2100.', 'Au rythme actuel, elle ne serait pas atteinte avant 2100.']
  ];
  for (const [k, en, fr] of F) add('fd.' + k, en, fr);

  // ---------- Country names (French) ----------
  const FR_NAMES = { AGO: 'Angola', BDI: 'Burundi', BFA: 'Burkina Faso', BWA: 'Botswana', CAF: 'République centrafricaine', CMR: 'Cameroun', COD: 'République démocratique du Congo',
    COG: 'Congo', COM: 'Comores', ERI: 'Érythrée', ETH: 'Éthiopie', GAB: 'Gabon', GMB: 'Gambie', GNB: 'Guinée-Bissau', GNQ: 'Guinée équatoriale', KEN: 'Kenya', LBR: 'Libéria',
    LSO: 'Lesotho', MDG: 'Madagascar', MLI: 'Mali', MOZ: 'Mozambique', MUS: 'Maurice', MWI: 'Malawi', NAM: 'Namibie', NER: 'Niger', NGA: 'Nigéria', RWA: 'Rwanda', SDN: 'Soudan',
    SLE: 'Sierra Leone', SOM: 'Somalie', SSD: 'Soudan du Sud', STP: 'Sao Tomé-et-Principe', SWZ: 'Eswatini', SYC: 'Seychelles', TCD: 'Tchad', TGO: 'Togo', TZA: 'Tanzanie',
    UGA: 'Ouganda', ZAF: 'Afrique du Sud', ZMB: 'Zambie', ZWE: 'Zimbabwe' };

  // ---------- Language state ----------
  const pick = () => {
    const u = new URLSearchParams(location.search).get('lang');
    if (u === 'en' || u === 'fr') return u;
    try { const s = localStorage.getItem('dhie-lang'); if (s === 'en' || s === 'fr') return s; } catch (e) { /* storage unavailable */ }
    return (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  };
  let lang = pick();
  const listeners = [];

  // ---------- Number formats ----------
  const LOC = {
    en: d3.formatLocale({ decimal: '.', thousands: ',', grouping: [3], currency: ['$', ''] }),
    fr: d3.formatLocale({ decimal: ',', thousands: ' ', grouping: [3], currency: ['', ' $'] })
  };
  const nf = (spec) => LOC[lang].format(spec);
  const num = (v, dp = 1, trim) => v == null ? '—' : nf(`,.${dp}${trim ? '~' : ''}f`)(v);
  const money = (v, dp = 1) => v == null ? '—' : (lang === 'fr' ? num(v, dp) + ' $' : '$' + num(v, dp));
  const pct = (v, dp = 1, trim) => v == null ? '—' : num(v, dp, trim) + (lang === 'fr' ? ' %' : '%');
  const musd = (v) => v == null ? '—' : (lang === 'fr' ? num(v, 0) + ' M$ US' : 'US$' + num(v, 0) + 'M');

  function t(key, vars) {
    let s = D[lang][key] ?? D.en[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? m : (typeof vars[k] === 'object' ? vars[k].b : vars[k])));
    return s;
  }
  // Fills el with a sentence; vars given as {b: text} become <b> elements. No HTML parsing.
  function tpl(el, key, vars = {}) {
    if (!el) return;
    const s = D[lang][key] ?? D.en[key] ?? key, frag = document.createDocumentFragment();
    for (const part of s.split(/(\{\w+\})/)) {
      const m = /^\{(\w+)\}$/.exec(part);
      if (!m) { if (part) frag.append(part); continue; }
      const v = vars[m[1]];
      if (v != null && typeof v === 'object') { const b = document.createElement('b'); b.textContent = v.b; frag.append(b); }
      else frag.append(v == null ? '—' : String(v));
    }
    el.replaceChildren(frag);
  }
  function apply(root = document) {
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    root.querySelectorAll('[data-lang]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
  }
  function setLang(l) {
    if (l !== 'en' && l !== 'fr' || l === lang) return;
    lang = l;
    try { localStorage.setItem('dhie-lang', l); } catch (e) { /* storage unavailable */ }
    apply(); listeners.forEach((f) => f(l));
  }
  const country = (code, en) => (lang === 'fr' && FR_NAMES[code]) || en;
  const date = (d) => new Date(d).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  window.I18N = { t, tpl, apply, setLang, lang: () => lang, onChange: (f) => listeners.push(f), num, money, pct, musd, country, date, noteCount: notes.length, dict: D };
})();
