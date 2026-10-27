/** Sujungia className reikšmes, praleisdamas tuščias. */
export const cn = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(" ");
