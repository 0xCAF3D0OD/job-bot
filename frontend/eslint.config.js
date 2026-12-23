import pluginVue from "eslint-plugin-vue";
import tseslint from "typescript-eslint";

// Les éléments en ligne que eslint-plugin-vue laisse déjà sur une ligne, plus le lien du routeur :
// un lien suivi d'un point s'écrit « <RouterLink …>texte</RouterLink>. », sans espace avant le
// point (docs/128).
const INLINE = ["a", "abbr", "audio", "b", "bdi", "bdo", "canvas", "cite", "code", "data", "del", "dfn", "em", "i", "iframe", "ins", "kbd", "label", "map", "mark", "noscript", "object", "output", "picture", "q", "ruby", "s", "samp", "small", "span", "strong", "sub", "sup", "svg", "time", "u", "var", "video"];
const IGNORED = ["pre", "textarea", ...INLINE, "RouterLink"];

export default tseslint.config(
  { ignores: ["dist/", "node_modules/", "src/api/schema.d.ts"] },
  ...tseslint.configs.recommended,
  ...pluginVue.configs["flat/recommended"],
  {
    files: ["**/*.vue"],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/singleline-html-element-content-newline": ["warn", { ignores: IGNORED }],
      "vue/multiline-html-element-content-newline": ["warn", { ignores: IGNORED }],
    },
  },
  // Les pages refaites à neuf (méthode « construire à neuf, puis remplacer », décision de Kevin du 22.12,
  // docs/decisions/2026-12-22-methode-nouveau-style.md) : seulement les pièces de src/ui/, jamais une ancienne pièce
  // (src/components/, src/views/) ni une feuille de style, pour qu'aucun ancien style ne s'applique. Les exceptions sont
  // les pièces sans planche, gardées telles quelles et listées dans la PR de la page.
  {
    files: ["src/pages/**/*.vue", "src/pages/**/*.ts", "src/ui/**/*.vue", "src/ui/**/*.ts"],
    ignores: ["src/pages/**/*.test.ts", "src/ui/**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/*.css", "**/views/*"],
              message: "Une page neuve n'importe aucune feuille de style ni aucune vue : ses pièces sont dans src/ui/.",
            },
            {
              group: [
                "**/components/**",
                // Offres (22.12) : sans planche dans le paquet, gardées telles quelles.
                "!**/components/ApplicationForm.vue",
                "!**/components/BottomSheet.vue",
                "!**/components/BusyButton.vue",
                "!**/components/DemoBanner.vue",
                "!**/components/FaceState.vue",
                "!**/components/FirstOffers.vue",
                "!**/components/NetworkError.vue",
                "!**/components/OfferDetail.vue",
                "!**/components/PlanLimit.vue",
                "!**/components/SidePanel.vue",
                // Envoyées (22.12) : sans planche dans le paquet, gardées telles quelles.
                "!**/components/AppIcon.vue",
                "!**/components/EngagementMoment.vue",
                "!**/components/InterviewPreparation.vue",
                "!**/components/LoadingBlocks.vue",
                "!**/components/MomentScreen.vue",
                "!**/components/SentDetail.vue",
                // Rendez-vous (22.12) : sans planche dans le paquet (ou refaites à part, question 1), gardées telles quelles.
                "!**/components/AppToast.vue",
                "!**/components/FeuilleNomSheet.vue",
                "!**/components/InlineConfirm.vue",
                "!**/components/MeetingPrepSheet.vue",
                "!**/components/MoreMenu.vue",
                "!**/components/NewMeetingSheet.vue",
                "!**/components/OrpMeetingForm.vue",
                "!**/components/OrpOutcomeSheet.vue",
                // Notifications (22.12) : sans planche dans le paquet, gardées telles quelles.
                "!**/components/FaceTransform.vue",
                "!**/components/NotificationActionSheet.vue",
                // Alertes e-mail (22.12) : parcours gardés tels quels (accord de Kevin du 22.12) ou sans planche.
                "!**/components/AlertsForward.vue",
                "!**/components/AlertsPanel.vue",
                "!**/components/AlertsSearchPanel.vue",
                "!**/components/AlertsWizard.vue",
                "!**/components/FormField.vue",
                "!**/components/SiteMail.vue",
                // Compte (22.12) : le logo et l'image de profil (photo, avatar ou initiales) de l'app, gardés tels quels.
                "!**/components/BrandMark.vue",
                "!**/components/ProfileImage.vue",
              ],
              message: "Une page neuve n'importe pas d'ancienne pièce : la refaire dans src/ui/ d'après la planche, ou la garder sans planche en la listant ici et dans la PR.",
            },
          ],
        },
      ],
    },
  },
);
