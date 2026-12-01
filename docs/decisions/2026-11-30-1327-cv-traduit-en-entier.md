## Le CV traduit en entier dans sa langue (Kevin, 30.11.2026, 13 h 27)

- Un CV en anglais ou en allemand est dans cette langue partout : titres de rubrique, intitulés, descriptions, compétences, niveaux de langue et dates (« Nov 2026 »). Avant, seuls le titre et le résumé l'étaient ; les blocs restaient dans leur langue d'origine.
- Restent tels quels : les noms propres, les noms d'entreprises et d'écoles, les technologies et les intitulés officiels de diplômes.
- Les blocs écrits dans une autre langue que le CV sont traduits par l'IA (prompt cv-translate-v1), une fois. La traduction est gardée dans la version et reprise par les suivantes tant que le bloc ne change pas. L'appel est compté dans le budget de l'IA ; il ne compte pas un CV de plus dans la formule.
- Le profil ne change pas : la traduction ne vaut que pour ce CV.
- Un test échoue s'il reste une phrase dans l'autre langue (tests/test_cvs.py, `foreign_sentences`). Le serveur journalise aussi le nombre de phrases restantes (`cv_translation_incomplete`), sans leur texte.
- Le choix de langue s'appelle « Langue du CV », comme sur les planches.
