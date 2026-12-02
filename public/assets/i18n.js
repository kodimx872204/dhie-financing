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
  add('nav.findings', 'Findings', 'Constats'); add('nav.targets', 'Targets', 'Cibles'); add('nav.sim', 'Simulator', 'Simulateur');
  add('nav.outcomes', 'Outcomes', 'Résultats'); add('nav.trend', 'Trends', 'Tendances'); add('nav.compare', 'Comparisons', 'Comparaisons');
  add('nav.data', 'Data', 'Données');
  add('lang.label', 'Language', 'Langue');
  add('hero.kicker', 'Data focus · Health financing', 'Données · Financement de la santé');
  add('hero.title', 'How the DRC pays for health, and how it compares', 'Comment la RDC finance la santé, et comment elle se compare');
  add('hero.lede', 'Over {win}, the DRC government spent {drc} per person on health (constant {y} US$), {pct} of the {grp} median of {med}. It ranks {rank} of {of}, where 1 is the highest.',
    'Sur la période {win}, l’État congolais a dépensé {drc} par habitant pour la santé (dollars constants de {y}), soit {pct} de la médiane des pays {grp} ({med}). La RDC se classe {rank}e sur {of}, 1 étant le niveau le plus élevé.');
  add('hero.byline', 'Data: {release} · {source}', 'Données : {release} · {source}');
  add('focus.title', 'Data in focus', 'Les chiffres clés');
  add('focus.gghed', 'government health spending per person in {year}, in constant {y} US$', 'de dépenses publiques de santé par habitant en {year}, en dollars constants de {y}');
  add('focus.share', 'of the government budget went to health in {year}. The Abuja target is 15%.', 'du budget de l’État consacré à la santé en {year}. La cible d’Abuja est de 15 %.');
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
  add('ind.cata10', 'Catastrophic health spending, >10% of household budget (% of population)', 'Dépenses de santé catastrophiques, >10 % du budget des ménages (% de la population)');
  add('ind.cata25', 'Catastrophic health spending, >25% of household budget (% of population)', 'Dépenses de santé catastrophiques, >25 % du budget des ménages (% de la population)');
  add('ind.cdr', 'Crude death rate (per 1,000 population)', 'Taux brut de mortalité (pour 1 000 habitants)');
  add('short.uhc_sci', 'UHC index', 'Indice CSU'); add('short.mmr', 'Maternal mortality', 'Mortalité maternelle'); add('short.u5mr', 'Under-5 mortality', 'Mortalité des moins de 5 ans');
  add('short.mort5_14', 'Mortality aged 5–14', 'Mortalité des 5–14 ans'); add('short.adult_mort', 'Adult mortality', 'Mortalité adulte');
  add('short.cata10', 'Catastrophic >10%', 'Catastrophiques >10 %'); add('short.cata25', 'Catastrophic >25%', 'Catastrophiques >25 %'); add('short.cdr', 'Crude death rate', 'Taux brut de mortalité');
  add('tgt.gghed_gge', 'Abuja 15%', 'Abuja 15 %'); add('tgt.gghed_gdp', '5% of GDP', '5 % du PIB'); add('tgt.oops_che', 'OOP ≤ 20%', 'Paiements directs ≤ 20 %');
  add('tgt.mmr', 'SDG 3.1: < 70', 'ODD 3.1 : < 70'); add('tgt.u5mr', 'SDG 3.2: ≤ 25', 'ODD 3.2 : ≤ 25');

  // ---------- Generic chart words ----------
  add('drc', 'DRC', 'RDC'); add('peerMedian', 'Peer median', 'Médiane des pairs'); add('middle50', 'Middle 50% of peers', '50 % centraux des pairs');
  add('middle50short', 'Middle 50%', '50 % centraux'); add('peersWithData', 'Peers with data', 'Pairs avec données');
  add('documented', 'documented', 'documenté'); add('estimate', 'WHO estimate', 'estimation OMS'); add('target', 'Target: {t}', 'Cible : {t}');
  add('nodata', 'No data for this selection.', 'Pas de données pour cette sélection.'); add('loadfail', 'This chart could not load.', 'Ce graphique n’a pas pu être chargé.');
  add('peerGroup', 'Peer group', 'Groupe de pairs'); add('otherCountries', 'Other countries', 'Autres pays'); add('trendLine', 'Trend across countries', 'Tendance entre pays');
  add('incomeTrend', 'Income trend', 'Tendance selon le revenu'); add('gdppc', 'GDP per person', 'PIB par habitant'); add('value', 'Value', 'Valeur');
  add('govHealthPc', 'Govt health spending', 'Dépenses publiques de santé'); add('perPerson', 'per person', 'par habitant');
  add('mix.gov', 'Government', 'État'); add('mix.oop', 'Out-of-pocket', 'Paiements directs'); add('mix.opv', 'Other private', 'Autres privés');
  add('mix.opvLong', 'Other private (insurance, NGOs, firms)', 'Autres privés (assurances, ONG, entreprises)'); add('mix.ext', 'External', 'Extérieur'); add('mix.extLong', 'External (donors)', 'Extérieur (bailleurs)');

  // ---------- Sections ----------
  add('sec.findings.k', 'Findings', 'Constats'); add('sec.findings.t', 'What this means for policy', 'Ce que cela implique pour les politiques');
  add('sec.findings.d', 'Generated from the data and the peer group selected above. Review before citing: these are prompts for discussion, not official recommendations.', 'Générés à partir des données et du groupe de comparaison choisi. À vérifier avant toute citation : ce sont des pistes de discussion, pas des recommandations officielles.');
  add('suggested', 'Suggested action: ', 'Action suggérée : '); add('nofindings', 'No major gaps found for this peer group.', 'Aucun écart majeur pour ce groupe de comparaison.');
  add('lvl.high', 'Priority', 'Prioritaire'); add('lvl.medium', 'Watch', 'À suivre'); add('lvl.ok', 'On track', 'En bonne voie');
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
  add('sim.p.current', 'Current policy', 'Politique actuelle'); add('sim.p.abuja', 'Abuja 15%', 'Abuja 15 %'); add('sim.p.revenue', 'Budget +5 pts of GDP', 'Budget +5 pts de PIB'); add('sim.p.both', 'Both', 'Les deux');
  add('sim.t.pc', 'Per person in {y}', 'Par habitant en {y}'); add('sim.t.pcs', 'current trend {v}', 'tendance actuelle {v}');
  add('sim.t.gdp', 'Share of GDP in {y}', 'Part du PIB en {y}'); add('sim.t.gdps', 'benchmark 5%', 'repère 5 %');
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
  add('th.cmp', 'Comparison country', 'Pays de comparaison'); add('th.peerMed', 'Peer median', 'Médiane des pairs'); add('th.mid50', 'Middle 50% of peers', '50 % centraux des pairs');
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
  add('trend.aria', '{ind}: DRC compared with the peer median and middle 50% of peers, {a} to {b}', '{ind} : la RDC comparée à la médiane et aux 50 % centraux des pairs, de {a} à {b}');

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
  add('mix.d', 'Share of current health spending by source. The peer row uses each share’s median across peers, rescaled to add to 100%.', 'Répartition des dépenses courantes de santé par source. La ligne des pairs utilise la médiane de chaque part, ramenée à un total de 100 %.');
  add('mix.aria', 'Health spending by source for DRC and peers', 'Dépenses de santé par source, RDC et pairs');
  add('rankAria', 'Ranking of DRC and peers by {ind}', 'Classement de la RDC et des pairs selon {ind}');
  add('score.t', 'Scorecard: all indicators, {win} median', 'Tableau de bord : tous les indicateurs, médiane {win}');
  add('score.d', 'Green: DRC is on the better side of the peer median. Red: on the worse side. External share and total government spending have no colour, as more is neither good nor bad in itself.', 'Vert : la RDC est du bon côté de la médiane des pairs. Rouge : du mauvais côté. La part extérieure et les dépenses publiques totales ne sont pas colorées, car un niveau plus élevé n’est en soi ni bon ni mauvais.');
  add('th.drc', 'DRC', 'RDC'); add('th.p25', '25th pct', '25e centile'); add('th.p75', '75th pct', '75e centile'); add('th.rank', 'DRC rank', 'Rang RDC'); add('th.of', 'Of', 'Sur'); add('th.range', 'DRC in the peer range', 'La RDC parmi les pairs');
  add('scoreAria', 'DRC {d} against peer middle 50% {a} to {b}', 'RDC {d} face aux 50 % centraux des pairs {a} à {b}');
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
    ['Targets:', 'Abuja Declaration (2001): 15% of government spending on health. Government health spending of at least 5% of GDP (Chatham House 2014; McIntyre, Meheus and Røttingen 2017). Out-of-pocket payments below 15–20% of health spending, the level below which catastrophic spending tends to be rare (WHO World Health Report 2010). These are benchmarks for discussion, not legal obligations.', 'Cibles :', 'Déclaration d’Abuja (2001) : 15 % des dépenses publiques consacrées à la santé. Dépenses publiques de santé d’au moins 5 % du PIB (Chatham House 2014 ; McIntyre, Meheus et Røttingen 2017). Paiements directs inférieurs à 15–20 % des dépenses de santé, seuil en dessous duquel les dépenses catastrophiques deviennent rares (Rapport sur la santé dans le monde 2010, OMS). Ce sont des repères de discussion, pas des obligations juridiques.'],
    ['Derived indicators:', 'government health spending as % of GDP = health spending % of GDP × government share of health spending; government spending (all sectors) as % of GDP = that figure ÷ health share of government spending. Both are exact identities in GHED.', 'Indicateurs dérivés :', 'dépenses publiques de santé en % du PIB = dépenses de santé en % du PIB × part de l’État dans les dépenses de santé ; dépenses publiques totales en % du PIB = ce chiffre ÷ part de la santé dans les dépenses publiques. Ce sont des identités exactes dans la GHED.'],
    ['Simulator:', 'government health spending per person = GDP per person × government spending/GDP × health share, calibrated on DRC’s latest actual value. Budget shares move linearly from today’s level to the chosen level by the target year.', 'Simulateur :', 'dépenses publiques de santé par habitant = PIB par habitant × dépenses publiques/PIB × part de la santé, calibré sur la dernière valeur observée de la RDC. Les parts budgétaires évoluent linéairement du niveau actuel au niveau choisi jusqu’à l’année cible.'],
    ['Coverage and outcomes', 'come from the WHO Global Health Observatory: UHC service coverage index (SDG 3.8.1); maternal mortality ratio (SDG 3.1.1); under-5 mortality (SDG 3.2.1, UN IGME 2025 estimates: the both-sexes rate is derived from UN IGME’s male and female estimates weighted by births, 1.03 boys per girl, which changes values by under 0.2% across plausible ratios); mortality aged 5–14; adult mortality (probability of dying between 15 and 60); population with catastrophic health spending above 10% and 25% of household budget (SDG 3.8.2, survey-based); crude death rate (shown for completeness, but mostly a reflection of age structure). Only national totals and observed years are used; WHO projections are left out. Mortality estimates are modelled and have wide uncertainty ranges.', 'Couverture et résultats', 'proviennent de l’Observatoire mondial de la santé de l’OMS : indice de couverture des services de la CSU (ODD 3.8.1) ; taux de mortalité maternelle (ODD 3.1.1) ; mortalité des moins de 5 ans (ODD 3.2.1, estimations UN IGME 2025 : le taux pour les deux sexes est dérivé des estimations masculines et féminines pondérées par les naissances, 1,03 garçon par fille, ce qui modifie les valeurs de moins de 0,2 % selon les rapports plausibles) ; mortalité des 5–14 ans ; mortalité adulte (probabilité de décéder entre 15 et 60 ans) ; population confrontée à des dépenses de santé catastrophiques supérieures à 10 % et 25 % du budget du ménage (ODD 3.8.2, enquêtes) ; taux brut de mortalité (présenté par souci d’exhaustivité, mais surtout lié à la structure par âge). Seuls les totaux nationaux et les années observées sont utilisés ; les projections de l’OMS sont exclues. Les estimations de mortalité sont modélisées et comportent de larges marges d’incertitude.'],
    ['SDG targets:', 'maternal mortality below 70 per 100,000 live births (SDG 3.1) and under-5 mortality of 25 per 1,000 or lower (SDG 3.2), both by 2030. The 3.1 target is a global average, so it is a demanding benchmark for an individual high-burden country.', 'Cibles des ODD :', 'mortalité maternelle inférieure à 70 pour 100 000 naissances vivantes (ODD 3.1) et mortalité des moins de 5 ans de 25 pour 1 000 ou moins (ODD 3.2), toutes deux d’ici 2030. La cible 3.1 est une moyenne mondiale : c’est un repère exigeant pour un pays à forte charge.'],
    ['Documented years only', 'keeps country-years that WHO’s metadata marks as documented or partially documented. Peer counts become thin after 2020, with none for SADC in 2022–2023, so the default uses all years.', 'Années documentées seulement', 'conserve les années que les métadonnées de l’OMS indiquent comme documentées ou partiellement documentées. Le nombre de pairs devient faible après 2020 (aucun pour la SADC en 2022–2023) ; par défaut, toutes les années sont utilisées.'],
    ['Cleaning:', 'where the health share of government spending repeats exactly for four or more years (carried forward by WHO), those years are treated as missing. This applies to DRC for 2000–2010. A missing external share is treated as 0.', 'Nettoyage :', 'lorsque la part de la santé dans les dépenses publiques se répète à l’identique pendant quatre ans ou plus (valeur reconduite par l’OMS), ces années sont traitées comme manquantes. C’est le cas de la RDC pour 2000–2010. Une part extérieure manquante est traitée comme nulle.'],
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
    ['priority.t', 'Health gets a small share of the government budget', 'La santé reçoit une faible part du budget de l’État'],
    ['priority.e', '{hs} of government spending went to health in {y}, against the Abuja target of 15% and a {grp} median of {med}. {pace}', '{hs} des dépenses publiques sont allés à la santé en {y}, contre une cible d’Abuja de 15 % et une médiane de {med} pour les pays {grp}. {pace}'],
    ['priority.a', 'Raising the health share by 1 percentage point adds about {pp} per person, roughly {tot} a year at {y} levels. Set a multi-year path for the health share in the budget framework.', 'Relever la part de la santé d’un point de pourcentage ajoute environ {pp} par habitant, soit près de {tot} par an aux niveaux de {y}. Inscrire une trajectoire pluriannuelle de la part santé dans le cadre budgétaire.'],
    ['fiscal.t', 'The overall budget is small for the economy', 'Le budget global est faible au regard de l’économie'],
    ['fiscal.e', 'Government spends {gge} of GDP across all sectors (median over {win}), against a {grp} median of {med}. A larger health share of a small budget still buys little.', 'L’État dépense {gge} du PIB tous secteurs confondus (médiane {win}), contre une médiane de {med} pour les pays {grp}. Une part santé plus grande d’un petit budget reste modeste.'],
    ['fiscal.a', 'Pair health advocacy with revenue mobilisation (tax administration, earmarked excise taxes on tobacco and alcohol). Test the combined effect in the simulator below.', 'Associer le plaidoyer pour la santé à la mobilisation des recettes (administration fiscale, accises affectées sur le tabac et l’alcool). Tester l’effet combiné dans le simulateur ci-dessous.'],
    ['gdp.t', 'Public health spending is far below 5% of GDP', 'Les dépenses publiques de santé sont très loin de 5 % du PIB'],
    ['gdp.e', 'Government health spending was {v} of GDP in {y}, against a 5% benchmark. {pace}', 'Les dépenses publiques de santé représentaient {v} du PIB en {y}, contre un repère de 5 %. {pace}'],
    ['gdp.a', 'Treat 5% of GDP as a long-term anchor; track annual progress towards it in the medium-term expenditure framework.', 'Faire de 5 % du PIB un point d’ancrage de long terme et suivre les progrès annuels dans le cadre de dépenses à moyen terme.'],
    ['oop.t', 'Households pay a large share at the point of care', 'Les ménages paient une large part au moment des soins'],
    ['oop.e', 'Out-of-pocket payments were {v} of health spending in {y}, against a 20% benchmark and a {grp} median of {med}.', 'Les paiements directs représentaient {v} des dépenses de santé en {y}, contre un repère de 20 % et une médiane de {med} pour les pays {grp}.'],
    ['oop.a', 'Prioritise pooled, prepaid funding (public budget, health insurance) and fee exemptions for priority services and poor households; monitor catastrophic spending through household surveys.', 'Privilégier le financement mutualisé et prépayé (budget public, assurance maladie) et les exemptions pour les services prioritaires et les ménages pauvres ; suivre les dépenses catastrophiques par des enquêtes auprès des ménages.'],
    ['donor.t', 'Heavy reliance on donor funding', 'Forte dépendance aux bailleurs'],
    ['donor.e', 'External sources funded {v} of health spending (median over {win}), against a {grp} median of {med}.', 'Les sources extérieures ont financé {v} des dépenses de santé (médiane {win}), contre une médiane de {med} pour les pays {grp}.'],
    ['donor.a', 'Map which programmes depend most on donors, agree transition and co-financing plans, and protect essential commodities (vaccines, HIV, TB and malaria) in the domestic budget.', 'Identifier les programmes les plus dépendants des bailleurs, convenir de plans de transition et de cofinancement, et protéger les produits essentiels (vaccins, VIH, tuberculose, paludisme) dans le budget national.'],
    ['income.t', 'Underspends even for its income level', 'Dépense peu, même au regard de son revenu'],
    ['income.e', 'Given its GDP per person, African countries in this data would typically show about {e} of government health spending per person; DRC shows {a} ({p} of that).', 'Compte tenu de son PIB par habitant, les pays africains de ces données afficheraient en général environ {e} de dépenses publiques de santé par habitant ; la RDC affiche {a} ({p} de ce niveau).'],
    ['income.a', 'The gap is a matter of budget priority and fiscal capacity, not only of national income: both can be acted on.', 'L’écart tient à la priorité budgétaire et à la capacité fiscale, pas seulement au revenu national : on peut agir sur les deux.'],
    ['uhc.t', 'Service coverage is low and has stalled', 'La couverture des services est faible et stagne'],
    ['uhc.e', 'DRC’s UHC service coverage index is {v} out of 100 ({y}){since}; the {grp} median is {med}.{eff}', 'L’indice de couverture des services de la CSU de la RDC est de {v} sur 100 ({y}){since} ; la médiane des pays {grp} est de {med}.{eff}'],
    ['uhc.same', ', unchanged since 2015', ', inchangé depuis 2015'], ['uhc.up', ', up {d} points since 2015', ', en hausse de {d} points depuis 2015'], ['uhc.down', ', down {d} points since 2015', ', en baisse de {d} points depuis 2015'],
    ['uhc.effOk', ' Given its government health spending, African countries in this data typically reach about {e}, so coverage is roughly what this level of spending buys: the spending level itself is the main constraint.', ' Au vu de ses dépenses publiques de santé, les pays africains de ces données atteignent en général environ {e} : la couverture correspond à peu près à ce que ce niveau de dépense permet, et c’est le niveau de dépense qui constitue la principale contrainte.'],
    ['uhc.effLow', ' Given its government health spending, African countries in this data typically reach about {e}, so DRC gets less coverage than its spending would predict, which points to efficiency problems as well as underfunding.', ' Au vu de ses dépenses publiques de santé, les pays africains de ces données atteignent en général environ {e} : la RDC obtient moins de couverture que sa dépense ne le laisserait prévoir, ce qui signale des problèmes d’efficience en plus du sous-financement.'],
    ['uhc.aOk', 'More public money is needed for coverage to rise; direct new funding to primary health care services that drive the coverage index (maternal and child health, infectious disease, NCD screening).', 'Des ressources publiques supplémentaires sont nécessaires pour faire progresser la couverture ; orienter les nouveaux financements vers les soins de santé primaires qui déterminent l’indice (santé maternelle et infantile, maladies infectieuses, dépistage des maladies non transmissibles).'],
    ['uhc.aLow', 'Combine more funding with efficiency measures: review how primary care budgets reach facilities, staffing and drug supply.', 'Associer davantage de financement à des mesures d’efficience : examiner comment les budgets des soins primaires parviennent aux formations sanitaires, au personnel et à l’approvisionnement en médicaments.'],
    ['mmr.t', 'Maternal deaths remain far above the SDG target', 'Les décès maternels restent très au-dessus de la cible des ODD'],
    ['mmr.e', 'Maternal mortality is about {v} per 100,000 live births (median over {win}), against the SDG 3.1 target of under 70 and a {grp} median of {med}. DRC ranks {r} of {n} (1 = lowest mortality).', 'La mortalité maternelle est d’environ {v} pour 100 000 naissances vivantes (médiane {win}), contre une cible ODD 3.1 inférieure à 70 et une médiane de {med} pour les pays {grp}. La RDC se classe {r}e sur {n} (1 = mortalité la plus faible).'],
    ['mmr.a', 'Protect funding for skilled birth attendance, emergency obstetric care and family planning; these are among the most cost-effective uses of additional public health money.', 'Protéger le financement de l’accouchement assisté par du personnel qualifié, des soins obstétricaux d’urgence et de la planification familiale : ce sont parmi les usages les plus coût-efficaces de ressources publiques supplémentaires.'],
    ['u5.t', 'Child deaths are high and no longer falling', 'La mortalité des enfants est élevée et ne baisse plus'],
    ['u5.e', 'Under-5 mortality is about {v} per 1,000 live births ({y}){since}: roughly one child in {k} dies before age five. The SDG 3.2 target is 25 and the {grp} median is {med}; DRC ranks {r} of {n} (1 = lowest).', 'La mortalité des moins de 5 ans est d’environ {v} pour 1 000 naissances vivantes ({y}){since} : environ un enfant sur {k} meurt avant cinq ans. La cible ODD 3.2 est de 25 et la médiane des pays {grp} est de {med} ; la RDC se classe {r}e sur {n} (1 = la plus faible).'],
    ['u5.since', ', against {v} in 2015', ', contre {v} en 2015'],
    ['u5.a', 'Prioritise funding for the main killers of young children (malaria, pneumonia, diarrhoea, newborn conditions, malnutrition): community case management, immunisation, and care around birth.', 'Prioriser le financement de la lutte contre les principales causes de décès des jeunes enfants (paludisme, pneumonie, diarrhée, affections néonatales, malnutrition) : prise en charge communautaire, vaccination et soins autour de la naissance.'],
    ['finprot.t', 'Financial protection data are out of date', 'Les données sur la protection financière sont anciennes'],
    ['finprot.e', 'The latest catastrophic health spending figure for DRC is from {y} ({v} of the population spending over 25% of their budget on health). Very low values in poor countries can reflect people going without care rather than good protection.', 'Le dernier chiffre de dépenses de santé catastrophiques pour la RDC date de {y} ({v} de la population consacrant plus de 25 % de son budget à la santé). Des valeurs très basses dans les pays pauvres peuvent traduire un renoncement aux soins plutôt qu’une bonne protection.'],
    ['finprot.a', 'Include a health spending module in the next national household survey, so SDG 3.8.2 can be monitored alongside the 38% out-of-pocket share.', 'Inclure un module sur les dépenses de santé dans la prochaine enquête nationale auprès des ménages, afin de suivre l’ODD 3.8.2 en parallèle de la part de 38 % des paiements directs.'],
    ['pace.y', 'At the current pace it would be reached around {y}.', 'Au rythme actuel, elle serait atteinte vers {y}.'],
    ['pace.never', 'At the current pace it would not be reached this century.', 'Au rythme actuel, elle ne serait pas atteinte au cours de ce siècle.']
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
