import type { DocumentKind, DocumentTemplate } from "./types";

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, string> = {
  trip_order: "Įsakymas dėl komandiravimo",
  trip_certificate: "Komandiruotės pažymėjimas",
};

/** Numatytieji šablonai — naudojami, kol įmonė neįrašė savo. */
export const DEFAULT_TEMPLATES: Record<DocumentKind, DocumentTemplate> = {
  trip_order: {
    kind: "trip_order",
    custom: false,
    title: "Įsakymas dėl komandiravimo",
    body: `# {{imone}}

## ĮSAKYMAS
## DĖL DARBUOTOJO KOMANDIRAVIMO

{{data}} Nr. {{nr}}

1. Komandiruoju {{pareigos}} {{darbuotojas}} ({{padalinys}}) į {{miestas}}, {{salis}}, {{laikotarpis}} ({{dienos}} d.).

2. Komandiruotės tikslas — {{tikslas}}. Priimanti organizacija: {{organizacija}}.

3. Kelionės būdas: {{transportas}}. Apgyvendinimas: {{apgyvendinimas}}.

4. Mokėti dienpinigius pagal Lietuvos Respublikos Vyriausybės 2004 m. balandžio 29 d. nutarimą Nr. 526: {{dienpinigiu_norma}} per dieną, iš viso {{dienpinigiai}}.

5. Apmokėti kelionės, gyvenamojo ploto nuomos ir kitas su komandiruote susijusias išlaidas pagal pateiktus dokumentus. Planuojamos išlaidos: {{planuojamos_islaidos}}.

6. Avansas: {{avansas}}.

7. Komandiruotės metu darbuotoją pavaduoja: {{pavaduoja}}.

8. Grįžus per {{ataskaitos_terminas}} d. pateikti avansinę apyskaitą su išlaidas pagrindžiančiais dokumentais.

{{parasai}}`,
  },
  trip_certificate: {
    kind: "trip_certificate",
    custom: false,
    title: "Komandiruotės pažymėjimas",
    body: `# {{imone}}

## KOMANDIRUOTĖS PAŽYMĖJIMAS

{{data}} Nr. {{nr}}

Pažymime, kad {{pareigos}} {{darbuotojas}} komandiruojamas (-a) į {{miestas}}, {{salis}}, {{laikotarpis}}.

Komandiruotės tikslas — {{tikslas}}.

Priimanti organizacija: {{organizacija}}.

Atvyko: ____________________     Išvyko: ____________________

Priimančios organizacijos atstovas: ____________________ (parašas, antspaudas)

{{parasai}}`,
  },
};
